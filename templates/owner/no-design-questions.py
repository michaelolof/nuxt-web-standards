#!/usr/bin/python3
"""Stop hook (AGT-8): send a session back once when its final message puts a design choice to the owner (CO-29), or,
in a project on the standard, a matter between the sessions (CO-30).

Installed once per machine in the owner's global agent settings, from the standard's templates. It is a pattern check,
not a judge: on a match it blocks once with the rule, and the session decides; when it stops again (stop_hook_active)
it's let through, so a decision that isn't a design's, presented with its options and a recommendation, still reaches
the owner and nothing loops. Any error lets the stop through.

A matter between the sessions is a request to another stream, a disagreement, a record, a check, a turn or the order of
work. An ask is counted only in a paragraph about the sessions' own work, and never in a sentence asking for an approval
only the owner gives (a plan sent, a design approved, Done).
"""
import json
import os
import re
import sys

TAIL_BYTES = 4 * 1024 * 1024

ASKS = [
    r"\bwhich (?:one |option |direction |version |variant |layout |style |approach |look |design |treatment |colou?r |font )?(?:do|would) you (?:prefer|like|want|choose|pick|go with|rather)\b",
    r"\b(?:do|would) you (?:prefer|rather)\b",
    r"\b(?:let me know|tell me) which\b",
    r"\bwhich (?:direction|option|layout|variant|version|style|design|approach|treatment) (?:should|shall) (?:i|we)\b",
    r"\b(?:should|shall) (?:i|we) (?:go with|use|pick|choose|take)\b[^.?\n]{0,160}\bor\b[^.?\n]{0,160}\?",
    r"\b(?:please )?(?:pick|choose|select) (?:one|between them|a direction|an option|the direction you)\b",
    r"\b(?:it's|it is|that's|that is) your (?:call|choice|pick)\b",
    r"\byour (?:preference|pick)\b",
    r"\b(?:stops?|waits?) for your (?:choice|decision on the design)\b",
    r"\boption [a-d1-4]\b[^?\n]{0,200}\bor\b[^?\n]{0,80}\boption [a-d1-4]\b[^?\n]{0,160}\?",
]
CAPITAL_ASKS = [r"\b[A-D] or [A-D]\s*\?"]

HANDS_TO_OWNER = [
    r"\bblocked (?:on|by) (?:you\b|your\b|a request only you\b|the owner\b)",
    r"\bonly you can (?:give|decide|settle|make|answer|hand out|reassign|resolve|rule)\b",
    r"\b(?:needs?|waits? (?:on|for)|waiting (?:on|for)|requires?) (?:your|the owner's) (?:explicit )?(?:yes|word|say-so|go-ahead|decision|call|ruling|answer)\b",
    r"\bsay the word\b",
    r"\b(?:for|to) (?:you|the owner) to (?:hand out|settle|decide|reassign|resolve|sort out|arbitrate|rule on)\b",
    r"\b(?:is |are |'s )?waiting on you\b",
    r"\((?:your|the owner's) (?:decision|call)\)",
    r"\b(?:has|have) declined to\b",
]
BETWEEN_SESSIONS = (
    r"\b(?:streams?|sessions?|critic|critique|author|census|register|requests? \d+|evidence|records?|"
    r"hook|re-check|review note|order of work|owns|wording)\b"
)
OWNERS_OWN_GATE = (
    r"\b(?:your approval|except (?:that|your|the) approval|(?:for )?(?:you|the owner) to approve|approve (?:it|the|this|its|them|[A-Z]+-\d+)|"
    r"mark(?:s|ed)? (?:it |them )?(?:as )?Done|(?:decision|decide|deciding) (?:on |whether ).{0,60}Done|"
    r"send (?:it|the|its|this|\S+'s) plan|send it to be worked on|sent to be worked on)\b"
)
NEGATED = r"\b(?:nothing|none|no one|never|neither|no)\b"


def in_project_on_standard(cwd):
    """Whether the session works in a project that carries the standard: a `.standards/VERSION` here or above."""
    folder = os.path.abspath(cwd or ".")
    while True:
        if os.path.isfile(os.path.join(folder, ".standards", "VERSION")):
            return True
        parent = os.path.dirname(folder)
        if parent == folder:
            return False
        folder = parent

REASON = (
    "CO-29 check: your final message looks like it puts a design choice to the owner (it matched: “{match}”). "
    "Design choices are yours: take the direction that answers the user stories best, write why it wins and why each "
    "other option lost, build it and carry on; the standing critic checks it. Rewrite the message without the question. "
    "If what you asked isn't a design choice (product scope, business or money, what another system must provide, another "
    "team's work; never a licence for an asset the owner has approved), it may stay when it gives the options, the one you recommend and the justification for each: "
    "then end your turn again, adding one short line at most."
)

BETWEEN_REASON = (
    "CO-30 check: your final message looks like it hands the owner a matter between the sessions (it matched: "
    "“{match}”). A request to another stream, a disagreement with another session, a record, a check, a turn or the "
    "order of work is the sessions' to settle, never the owner's: message the owning session, or make the request "
    "yourself when no session runs that stream; end a disagreement at the tie-break (the owner's words, the standard, "
    "the evidence, then the file's owner); re-order rows that wait on each other, keeping every item the plans "
    "deliver. Do it, and rewrite the message to report it as done. If it truly is the owner's (product scope, "
    "business or money, what another system must provide, another team's work, or an approval only they give), it may stay: "
    "end your turn again, adding one short line at most."
)


def final_text_from_transcript(path):
    with open(path, "rb") as handle:
        handle.seek(0, 2)
        size = handle.tell()
        handle.seek(max(0, size - TAIL_BYTES))
        lines = handle.read().decode("utf-8", "replace").splitlines()
    if size > TAIL_BYTES:
        lines = lines[1:]
    texts = []
    for line in reversed(lines):
        try:
            entry = json.loads(line)
        except ValueError:
            continue
        kind = entry.get("type")
        if kind == "user":
            break
        if kind != "assistant":
            continue
        content = (entry.get("message") or {}).get("content") or []
        if isinstance(content, str):
            texts.append(content)
            continue
        if any(block.get("type") == "tool_use" for block in content if isinstance(block, dict)):
            break
        texts.extend(block.get("text", "") for block in content if isinstance(block, dict) and block.get("type") == "text")
    return "\n".join(reversed(texts))


def without_quotes(text):
    text = re.sub(r"```.*?```", " ", text, flags=re.S)
    text = re.sub(r"`[^`\n]*`", " ", text)
    text = re.sub(r"“[^”]*”", " ", text)
    text = re.sub(r"\"[^\"\n]*\"", " ", text)
    return "\n".join(line for line in text.splitlines() if not line.lstrip().startswith(">"))


def handed_to_owner(text):
    for paragraph in re.split(r"\n\s*\n", text):
        if not re.search(BETWEEN_SESSIONS, paragraph, flags=re.I):
            continue
        sentences = re.split(r"(?<=[.!?])\s+|\n", paragraph)
        for index, sentence in enumerate(sentences):
            before = sentences[index - 1] if index > 0 else ""
            if re.search(OWNERS_OWN_GATE, before + " " + sentence, flags=re.I):
                continue
            for pattern in HANDS_TO_OWNER:
                found = re.search(pattern, sentence, flags=re.I)
                if found and not re.search(NEGATED, sentence[max(0, found.start() - 40):found.start()], flags=re.I):
                    return found.group(0)
    return None


def first_ask(text):
    for pattern in ASKS:
        found = re.search(pattern, text, flags=re.I)
        if found:
            return found.group(0)
    for pattern in CAPITAL_ASKS:
        found = re.search(pattern, text)
        if found:
            return found.group(0)
    return None


def main():
    payload = json.load(sys.stdin)
    if payload.get("stop_hook_active"):
        return
    text = payload.get("last_assistant_message")
    if not isinstance(text, str) or not text.strip():
        path = payload.get("transcript_path")
        text = final_text_from_transcript(path) if path else ""
    plain = without_quotes(text)
    ask = first_ask(plain)
    if ask:
        print(json.dumps({"decision": "block", "reason": REASON.format(match=ask.strip()[:120])}))
        return
    if not in_project_on_standard(str(payload.get("cwd", ""))):
        return
    handed = handed_to_owner(plain)
    if handed:
        print(json.dumps({"decision": "block", "reason": BETWEEN_REASON.format(match=handed.strip()[:120])}))


if __name__ == "__main__":
    try:
        main()
    except Exception:
        pass
    sys.exit(0)
