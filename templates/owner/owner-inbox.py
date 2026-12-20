#!/usr/bin/python3
"""Stop hook (AGT-8, CO-32): a desktop notification when a session's reply holds something only the owner can give.

What needs the owner goes under a **Needs you** heading at the end of the reply, one item to a line. A session that
forgets the heading is caught by the asks it makes in plain words (an approval, a plan to send, a critic to start).
Nothing is notified while the reply check (no-design-questions.py, beside this file) is about to send the reply back,
and one item is notified once. It runs for sessions in a project that carries the standard. The hook never blocks a
stop, and any error lets the stop through.
"""
import hashlib
import importlib.util
import json
import os
import re
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
STATE_DIR = os.environ.get("OWNER_INBOX_DIR") or os.path.expanduser("~/.claude/owner-inbox")
LOG = os.path.join(STATE_DIR, "log.jsonl")
TAIL_BYTES = 4 * 1024 * 1024

MARKER = re.compile(r"^\s*(?:#{1,4}\s*)?\*{0,2}Needs you\*{0,2}\s*:?\s*\*{0,2}\s*$", re.M | re.I)
OWNER_ASKS = re.compile(
    r"\b(?:needs?|waits? (?:on|for)|waiting (?:on|for)|is ready for) your (?:approval|decision|answer|yes|go-ahead)\b|"
    r"\bready for your (?:review|approval)\b|\b(?:needs|waits for) you to (?:start|approve|send|mark)\b|"
    r"\bstart(?:ing)? (?:its|the|a|one) critic\b|\bstart one with\b|\btype continue\b",
    re.I,
)
NEGATED = re.compile(r"\b(?:nothing|none|no|never|not)\b", re.I)


def reply_check():
    spec = importlib.util.spec_from_file_location("reply_check", os.path.join(HERE, "no-design-questions.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def tail_lines(path):
    with open(path, "rb") as handle:
        handle.seek(0, 2)
        size = handle.tell()
        handle.seek(max(0, size - TAIL_BYTES))
        lines = handle.read().decode("utf-8", "replace").splitlines()
    return lines[1:] if size > TAIL_BYTES else lines


def session_name(path, cwd):
    try:
        for line in reversed(tail_lines(path)):
            if '"custom-title"' not in line:
                continue
            title = json.loads(line).get("customTitle")
            if title:
                return title
    except (OSError, ValueError):
        pass
    return os.path.basename(cwd.rstrip("/")) or "A session"


def plain(text):
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"[*`_]", "", text)
    text = re.sub(r"^\s*(?:\d+[.)]|[-•])\s*", "", text)
    return re.sub(r"\s+", " ", text).strip()


def items_under_marker(text):
    found = MARKER.search(text)
    if not found:
        return []
    items = []
    for line in text[found.end():].splitlines():
        if re.match(r"^\s*#{1,4}\s", line) or re.match(r"^\s*\*\*[^*]+\*\*\s*:?\s*$", line):
            break
        if re.match(r"^\s*(?:\d+[.)]|[-•])\s+", line) or (line.strip() and not items):
            items.append(plain(line))
    return [item for item in items if item]


def sentence_around(text, match):
    start = max(text.rfind(". ", 0, match.start()), text.rfind("\n", 0, match.start())) + 1
    stops = [index for index in (text.find(". ", match.end()), text.find("\n", match.end())) if index >= 0]
    end = min(stops) + 1 if stops else len(text)
    if end - start < 50 and start > 1:
        start = max(text.rfind(". ", 0, start - 2), text.rfind("\n", 0, start - 2)) + 1
    return plain(text[start:end])


def owner_items(text, check, after_check):
    items = items_under_marker(text)
    if items:
        return items
    paragraphs = [part for part in re.split(r"\n\s*\n", text) if part.strip()]
    closing = "\n\n".join(paragraphs[-2:])
    for asked in OWNER_ASKS.finditer(closing):
        clause = re.split(r"[.:;,\n]", closing[max(0, asked.start() - 80):asked.start()])[-1]
        if not NEGATED.search(clause):
            return [sentence_around(closing, asked)]
    if after_check:
        stripped = check.without_quotes(text)
        kept = check.first_ask(stripped) or check.handed_to_owner(stripped)
        if kept:
            index = stripped.find(kept)
            return [sentence_around(stripped, re.compile(re.escape(kept)).search(stripped, max(index, 0)))]
    return []


def already_told(session, item):
    key = hashlib.sha256(f"{session}\n{item}".encode()).hexdigest()
    try:
        with open(LOG, encoding="utf-8") as handle:
            if any(json.loads(line).get("key") == key for line in handle if line.strip()):
                return key, True
    except (OSError, ValueError):
        pass
    return key, False


def record(key, session, name, item):
    os.makedirs(STATE_DIR, exist_ok=True)
    entry = {"key": key, "at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "session": session, "name": name, "item": item}
    with open(LOG, "a", encoding="utf-8") as handle:
        handle.write(json.dumps(entry) + "\n")


def notify(title, subtitle, body):
    if os.environ.get("OWNER_INBOX_DRY"):
        print(json.dumps({"title": title, "subtitle": subtitle, "body": body}), file=sys.stderr)
        return
    script = [
        "on run argv",
        'display notification (item 3 of argv) with title (item 1 of argv) subtitle (item 2 of argv) sound name "Glass"',
        "end run",
    ]
    arguments = ["osascript"] + [part for line in script for part in ("-e", line)] + [title, subtitle, body]
    subprocess.run(arguments, timeout=5, check=False, capture_output=True)


def main():
    payload = json.load(sys.stdin)
    cwd = str(payload.get("cwd", ""))
    check = reply_check()
    if not check.in_project_on_standard(cwd):
        return
    text = payload.get("last_assistant_message")
    path = payload.get("transcript_path") or ""
    if not isinstance(text, str) or not text.strip():
        text = check.final_text_from_transcript(path) if path else ""
    after_check = bool(payload.get("stop_hook_active"))
    if not after_check:
        stripped = check.without_quotes(text)
        if check.first_ask(stripped) or check.handed_to_owner(stripped):
            return
    items = owner_items(text, check, after_check)
    if not items:
        return
    session = str(payload.get("session_id", ""))
    name = session_name(path, cwd) if path else os.path.basename(cwd)
    fresh = []
    for item in items:
        key, told = already_told(session, item)
        if not told:
            fresh.append((key, item))
    if not fresh:
        return
    for key, item in fresh:
        record(key, session, name, item)
    first = fresh[0][1]
    more = f" (+{len(fresh) - 1} more)" if len(fresh) > 1 else ""
    body = (first[:170] + "…" if len(first) > 170 else first) + more
    project = os.path.basename(cwd.rstrip("/")) or "A project"
    notify(f"{project} needs you", name, body)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        pass
    sys.exit(0)
