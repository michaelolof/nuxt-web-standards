// The tooling's tests (TST-9): each check has a case it reports and one it doesn't; setup writes into an empty folder,
// leaves an existing file alone and replaces it only with --force (ADO-6); the harness refuses and allows as DPR-1 says;
// the critic's clock walks a job once and re-checks it in rounds that narrow (DPR-11); a check covers only what changed,
// and a re-check only what failed and changed since (IMP-18, IMP-8); throwaway output stays in temp/ (LAY-17).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { checks, contrastOf, newerVersions, patternRows, projectProblems, propertiesOf, refusedLibraries, repositoryOf } from "./check.mjs";
import { configProblems, withDefaults } from "./config.mjs";
import { closePhase, minutes, noticesOf, queueOf, Refusal, step } from "./critique-clock.mjs";
import { emptyLessons, inboxOf, lessonProblems, lessonsOf, withArea, withLesson } from "./critique-lesson.mjs";
import { callKind, designPaths, guardDecision, harnessMode, missingToHandOver, missingToOpen, ranWhole } from "./design-harness.mjs";
import { coreCrafts, craftFolder, harnessCallOf, harnessShortfallOf, harnessUseOf, openDesignToolRefusal } from "./harness-record.mjs";
import { auditScope, inScope, problemsOf } from "./audit-stories.mjs";
import { differencesOf, surfaceOf } from "./parity.mjs";
import { scoreOf, wordsOf } from "./inventory.mjs";
import { changedStories, checkScope, fingerprintOf, lastRound, recordRound, roundProblem, scopeRefusal, storiesOfFiles } from "./scope.mjs";
import { agentSettings, mcpJson, mergedScripts, setUp } from "./setup.mjs";
import { brokenLinks, chapterFiles, chapterProblems, maxWords, readChapter, slugOf, standardProblems, standardRoot } from "./standards.mjs";
import { strayPath, strayWrite, withTempIgnored } from "./temp.mjs";
import { withPorts } from "./with-ports.mjs";
import { listLines, workList, workRefusal, workStep } from "./work.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));

/** @returns A fresh folder in the system's temporary space. */
function scratch() {
    return mkdtempSync(join(tmpdir(), "standards-test-"));
}

/** Writes a file, making its folders. */
function put(root, path, text) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), text);
}

const config = withDefaults({ owner: "The owner", designSystem: { name: "Sample", tokenPrefix: "ds-", prefix: "Ds" } });

describe("the standard itself", () => {
    it("has no problems: every chapter's table matches its sections, links resolve, RULES.md and MANIFEST.json are current", () => {
        assert.deepEqual(standardProblems(standardRoot), []);
    });

    it("slugs a heading as GitHub does", () => {
        assert.equal(slugOf("LAY-1 · The root layout"), "lay-1--the-root-layout");
        assert.equal(slugOf("AGT-1 · `AGENTS.md` is every agent's entry"), "agt-1--agentsmd-is-every-agents-entry");
    });

    it("refuses a one-liner past the word limit", () => {
        const chapter = readChapter(standardRoot, chapterFiles(standardRoot)[0]);
        const long = { ...chapter, rows: [{ ...chapter.rows[0], rule: "word ".repeat(maxWords + 1) }, ...chapter.rows.slice(1)] };

        assert.ok(chapterProblems(long).some((problem) => problem.includes("words")));
    });

    it("refuses a Why that tells one project's story, and passes one that gives the reason", () => {
        const chapter = readChapter(standardRoot, chapterFiles(standardRoot)[0]);
        const withWhy = (why) => ({
            ...chapter,
            sections: chapter.sections.map((section, at) => (at === 0 ? { ...section, body: `**Rule.** One.\n\n**Why.** ${why}\n\n**Checked by.** review.\n` } : section)),
        });
        const stories = (why) => chapterProblems(withWhy(why)).filter((problem) => problem.includes("(ADO-9)"));

        assert.equal(stories("The owner, 3 March 2026: sizes were\nall over the place.").length, 1);
        assert.equal(stories("Someone said \"there should be one consistent way of doing things\".").length, 1);
        assert.deepEqual(stories("The owner answers by number, and a 500 (\"Could not load\") stops them."), []);
    });

    it("names one repository to install from, everywhere", () => {
        const repository = repositoryOf(standardRoot);
        const documents = [...readdirSync(standardRoot).filter((name) => name.endsWith(".md")), "templates/AGENTS.md"];
        const named = documents.flatMap((name) => {
            const text = readFileSync(join(standardRoot, name), "utf8");

            assert.doesNotMatch(text, /--prefix \.standards </u, `${name} leaves the repository to be filled in`);

            return [...text.matchAll(/https:\/\/github\.com\/[\w.-]+\/nuxt-web-standards/gu)].map((found) => `${found[0]}.git`);
        });

        assert.ok(named.length > 0);
        assert.deepEqual([...new Set(named)], [repository]);
    });

    it("finds a broken link", () => {
        const root = scratch();

        put(root, "01-one.md", "[two](02-two.md#nowhere) and [none](03-none.md)\n");
        put(root, "02-two.md", "# Two\n\n## Somewhere\n");
        assert.equal(brokenLinks(root).length, 2);
        rmSync(root, { recursive: true });
    });
});

describe("the config", () => {
    it("refuses an unknown key and a missing required one", () => {
        const problems = configProblems({ colour: "red" });

        assert.ok(problems.some((problem) => problem.includes("unknown key \"colour\"")));
        assert.ok(problems.some((problem) => problem.includes("\"owner\" is required")));
    });

    it("fills defaults at every depth, and takes a list whole", () => {
        const given = withDefaults({ designSystem: { tokens: { css: "app/assets/generated/system.css" }, foundations: ["Colour"] } });

        assert.equal(config.ports.storybook, 6006);
        assert.equal(config.designSystem.source, "vendor/design-system");
        assert.equal(given.designSystem.tokens.css, "app/assets/generated/system.css");
        assert.equal(given.designSystem.tokens.resolver, "design/tokens/tokens.resolver.json");
        assert.deepEqual(given.designSystem.foundations, ["Colour"]);
        assert.equal(given.designSystem.origin, "adopted");
    });

    it("refuses an origin that's neither built nor adopted", () => {
        assert.ok(configProblems({ owner: "O", designSystem: { name: "K", tokenPrefix: "k-", origin: "borrowed" } }).some((problem) => problem.includes("designSystem.origin")));
    });
});

describe("pnpm standards:check", () => {
    it("reports a folder the root doesn't have, and a domain folder in components", () => {
        const root = scratch();

        mkdirSync(join(root, "lib"));
        mkdirSync(join(root, "app/components/customers"), { recursive: true });

        const problems = checks.layout({ root, config });

        assert.ok(problems.some((problem) => problem.startsWith("LAY-1: lib/")));
        assert.ok(problems.some((problem) => problem.startsWith("LAY-2: app/components/customers/")));
        rmSync(root, { recursive: true });
    });

    it("reports a folder inside a feature, and passes a flat one", () => {
        const root = scratch();

        put(root, "app/features/invoices/InvoicesPage.vue", "<template><p /></template>");
        assert.deepEqual(checks.features({ root, config }), []);
        mkdirSync(join(root, "app/features/invoices/parts"));
        assert.equal(checks.features({ root, config }).length, 1);
        rmSync(root, { recursive: true });
    });

    it("reports names: a UI part without the prefix, a kebab-case component, a camelCase file", () => {
        const root = scratch();

        put(root, "app/components/ui/Button.vue", "");
        put(root, "app/features/invoices/invoice-list.vue", "");
        put(root, "shared/formatMoney.ts", "");
        put(root, "shared/format-money.ts", "");

        const problems = checks.names({ root, config });

        assert.equal(problems.length, 3);
        rmSync(root, { recursive: true });
    });

    it("reports a page that declares no permission, and passes one that says why it's open", () => {
        const root = scratch();

        put(root, "app/pages/index.vue", "<script setup lang=\"ts\">\ndefinePageMeta({ layout: \"default\" });\n</script>");
        put(root, "app/pages/sign-in.vue", "<script setup lang=\"ts\">\ndefinePageMeta({ public: \"the door\" });\n</script>");

        const problems = checks.pages({ root, config });

        assert.equal(problems.length, 1);
        assert.match(problems[0] ?? "", /index\.vue/u);
        rmSync(root, { recursive: true });
    });

    it("reads the project's own catalogue, and reports a pattern naming no file or a missing one, and one out of order", () => {
        const root = scratch();
        const rows = Array.from({ length: 4 }, (_, at) => `| P-${String(at + 1).padStart(2, "0")} | A pattern | not used: none yet |`);

        rows[0] = "| P-01 | A listing | `app/components/patterns/ListingFrame.vue` |";
        rows[1] = "| P-02 | A record | (to map) |";
        put(root, "design/PATTERNS.md", rows.join("\n"));
        assert.equal(patternRows(rows.join("\n")).length, 4);

        const problems = checks.patterns({ root, config });

        assert.ok(problems.some((problem) => problem.includes("P-01 names app/components/patterns/ListingFrame.vue")));
        assert.ok(problems.some((problem) => problem.includes("P-02 names no component")));
        assert.equal(problems.length, 2);
        put(root, "design/PATTERNS.md", "| P-01 | A listing | not used: none yet |\n| P-03 | A record | not used: none yet |");
        assert.ok(checks.patterns({ root, config }).some((problem) => problem.includes("P-03 is out of order")));
        put(root, "design/PATTERNS.md", "| ID | Pattern | Components and stories |\n| --- | --- | --- |\n");
        assert.deepEqual(checks.patterns({ root, config }), []);
        rmSync(root, { recursive: true });
    });

    it("reports a store not listed in the config", () => {
        const root = scratch();

        put(root, "app/stores/session.ts", "");
        assert.equal(checks.stores({ root, config }).length, 1);
        assert.deepEqual(checks.stores({ root, config: { ...config, stores: [{ name: "session", job: "who's signed in" }] } }), []);
        rmSync(root, { recursive: true });
    });

    it("reads the refused libraries from LAY-13's table, and reports a range, a refused library and a CSS framework", () => {
        const refused = refusedLibraries();
        const root = scratch();
        const name = [...refused.keys()][0] ?? "";

        assert.ok(refused.size > 0);
        put(root, "package.json", JSON.stringify({ packageManager: "pnpm@9.15.9", dependencies: { vue: "^3.5.0", [name]: "1.0.0", tailwindcss: "4.0.0" } }));

        const problems = checks.dependencies({ root, config, standardRoot }, {});

        assert.ok(problems.some((problem) => problem.startsWith("LAY-12: vue")));
        assert.ok(problems.some((problem) => problem.startsWith(`LAY-13: ${name}`)));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-10: tailwindcss")));
        assert.ok(problems.some((problem) => problem.startsWith("LAY-14: eslint-plugin-vue")));
        rmSync(root, { recursive: true });
    });

    it("reports a Nuxt config that doesn't load Nuxt's ESLint module or leaves its formatting on", () => {
        const root = scratch();
        const styleProblems = () => checks.dependencies({ root, config, standardRoot }, {}).filter((problem) => problem.startsWith("STY-1"));

        put(root, "package.json", JSON.stringify({ packageManager: "pnpm@9.15.9" }));
        put(root, "nuxt.config.ts", "export default defineNuxtConfig({});\n");
        assert.equal(styleProblems().length, 2);
        assert.ok(checks.dependencies({ root, config, standardRoot }, {}).some((problem) => problem.startsWith("LAY-14: @nuxt/eslint")));
        put(root, "nuxt.config.ts", "export default defineNuxtConfig({ modules: [\"@nuxt/eslint\"], eslint: { config: { stylistic: false } } });\n");
        assert.deepEqual(styleProblems(), []);
        rmSync(root, { recursive: true });
    });

    it("reports a data store only where the server forwards to an upstream", () => {
        const root = scratch();

        put(root, "package.json", JSON.stringify({ packageManager: "pnpm@9.15.9", dependencies: { ioredis: "5.0.0" } }));
        assert.ok(!checks.dependencies({ root, config, standardRoot }, {}).some((problem) => problem.startsWith("SRV-9")));
        assert.ok(checks.dependencies({ root, config: { ...config, upstream: { name: "orders" } }, standardRoot }, {}).some((problem) => problem.startsWith("SRV-9")));
        rmSync(root, { recursive: true });
    });

    it("reports a fixture where there's an upstream, and a mocked project without dev:mocks or the tests' own copies", () => {
        const root = scratch();
        const mocked = { ...config, upstream: { name: "orders" }, mocks: {} };

        put(root, "tests/fixtures/customers.json", "[]");
        put(root, "design/screens/Invoices.recording.json", "{}");
        assert.deepEqual(checks.mocks({ root, config }), []);
        assert.equal(checks.mocks({ root, config: { ...config, upstream: { name: "orders" } } }).length, 2);
        rmSync(join(root, "tests"), { recursive: true });
        rmSync(join(root, "design"), { recursive: true });
        put(root, "package.json", JSON.stringify({ scripts: {} }));
        put(root, ".env.test", "MOCK_DATASET=shared\n");
        assert.deepEqual(checks.mocks({ root, config: mocked }).map((problem) => problem.slice(0, 6)), ["MCK-1:", "MCK-10"]);
        put(root, "package.json", JSON.stringify({ scripts: { "dev:mocks": "node scripts/dev-mocks.mjs" } }));
        put(root, ".env.test", "NUXT_ENVIRONMENT=test\nMOCK_DATASET=per-sign-in\n");
        assert.deepEqual(checks.mocks({ root, config: mocked }), []);
        rmSync(root, { recursive: true });
    });

    it("reports a story titled outside the sections", () => {
        const root = scratch();

        put(root, "design/screens/Invoices.stories.ts", "export default { title: \"Screens/Invoices\" };");
        put(root, "design/screens/Other.stories.ts", "export default { title: \"Misc/Other\" };");
        assert.equal(checks.stories({ root, config }).length, 1);
        rmSync(root, { recursive: true });
    });

    it("computes contrast, and reads a stylesheet's light and dark properties", () => {
        assert.equal(Math.round(contrastOf("#000000", "#ffffff")), 21);

        const sheet = propertiesOf(":root { --a: #fff; } [data-theme=\"dark\"] { --a: #000; }");

        assert.equal(sheet.light["--a"], "#fff");
        assert.equal(sheet.dark["--a"], "#000");
    });

    it("reports a theme role set to a literal, and a pair under its contrast", () => {
        const root = scratch();

        put(root, "vendor/design-system/tokens.css", ":root { --ds-ink: #777777; --ds-paper: #ffffff; }");
        put(root, "app/assets/scss/theme.scss", ":root { --text: var(--ds-ink); --page: var(--ds-paper); --edge: #000; }");

        const pairs = [{ fore: "--text", back: "--page", contrast: 4.5 }];
        const problems = checks.theme({ root, config: { ...config, themeRoles: { file: "app/assets/scss/theme.scss", pairs } } });

        assert.ok(problems.some((problem) => problem.includes("--edge")));
        assert.ok(problems.some((problem) => problem.includes("--text on --page") && problem.includes("light")));
        rmSync(root, { recursive: true });
    });

    it("reports drift: an edited, added or missing file in .standards/", () => {
        const root = scratch();

        put(root, ".standards/VERSION", "0.1.0\n");
        put(root, ".standards/MANIFEST.json", JSON.stringify({ version: "0.1.0", files: { VERSION: "0", "GONE.md": "0" } }));
        put(root, ".standards/EXTRA.md", "");

        const problems = checks.drift({ root, config });

        assert.equal(problems.length, 3);
        rmSync(root, { recursive: true });
    });

    it("reports a project with no config", async () => {
        const root = scratch();

        assert.match((await projectProblems(root))[0] ?? "", /ADO-4/u);
        rmSync(root, { recursive: true });
    });
});

describe("pnpm standards:check --remote", () => {
    it("names the versions tagged after the project's, and nothing for one that's current", () => {
        const tags = "a1\trefs/tags/v0.9.0\nb2\trefs/tags/v0.10.0\nb2\trefs/tags/v0.10.0^{}\nc3\trefs/tags/v0.10.1\nd4\trefs/tags/draft\n";

        assert.deepEqual(newerVersions("0.9.0", tags), ["0.10.0", "0.10.1"]);
        assert.deepEqual(newerVersions("0.10.1", tags), []);
    });
});

describe("pnpm standards:setup", () => {
    it("writes into an empty folder, leaves an existing file alone, and replaces it only with --force", () => {
        const root = scratch();

        cpSync(standardRoot, join(root, ".standards"), { recursive: true, filter: (path) => !path.includes("node_modules") });
        put(root, "package.json", JSON.stringify({ name: "sample", scripts: { lint: "eslint ." } }));

        const first = setUp(root, config, { packageManager: "pnpm@9.15.9" });

        assert.ok(first.written.includes("AGENTS.md"));
        assert.ok(first.written.includes(".claude/settings.json"));
        assert.ok(first.written.includes(".gitignore (temp/ added)"));
        assert.match(readFileSync(join(root, ".gitignore"), "utf8"), /^\/temp\/$/mu);
        assert.ok(first.linked.includes(".claude/skills/open-design"));
        assert.ok(lstatSync(join(root, ".claude/skills/critique")).isSymbolicLink());
        assert.match(readFileSync(join(root, ".claude/skills/critique/SKILL.md"), "utf8"), /standing critic/u);

        const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

        assert.equal(manifest.scripts.lint, "eslint .");
        assert.equal(manifest.packageManager, "pnpm@9.15.9");
        assert.equal(manifest.devDependencies["@nuxt/eslint"], "1.17.0");
        assert.equal(manifest.devDependencies.vitest, "4.1.11");
        assert.equal(manifest.devDependencies["vue-tsc"], "3.3.11");
        assert.ok(first.todo.some((line) => line.startsWith("STY-1")));
        assert.ok("standards:check" in manifest.scripts);
        assert.ok(!("contracts:pull" in manifest.scripts));

        writeFileSync(join(root, "AGENTS.md"), "# Mine\n");

        const second = setUp(root, config, { packageManager: "pnpm@9.15.9" });

        assert.ok(second.kept.includes("AGENTS.md"));
        assert.ok(second.kept.some((line) => line.startsWith("package.json script lint")));
        assert.equal(readFileSync(join(root, "AGENTS.md"), "utf8"), "# Mine\n");

        const dry = setUp(root, config, { force: true, dryRun: true, packageManager: "pnpm@9.15.9" });

        assert.ok(dry.written.includes("AGENTS.md"));
        assert.equal(readFileSync(join(root, "AGENTS.md"), "utf8"), "# Mine\n");

        setUp(root, config, { force: true, packageManager: "pnpm@9.15.9" });
        assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /\*\*Owner\.\*\* The owner/u);
        assert.equal(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts.lint, JSON.parse(readFileSync(join(standardRoot, "templates/package-scripts.json"), "utf8")).scripts.lint);
        rmSync(root, { recursive: true });
    });

    it("points another session folder's wiring at the project's standard", () => {
        const settings = agentSettings("/work/app", "../docs");

        assert.match(mcpJson("/work/app", "../docs"), /"\.\.\/app\/\.standards\/tools\/mcp\/open-design\.mjs"/u);
        assert.match(settings, /\$CLAUDE_PROJECT_DIR\/\.\.\/app\/\.standards\/hooks\/design-guard\.mjs/u);
        assert.match(agentSettings("/work/app", "."), /\$CLAUDE_PROJECT_DIR\/\.standards\/hooks\/before-stop\.mjs/u);

        const hooks = JSON.parse(agentSettings("/work/app", ".")).hooks.PreToolUse;

        assert.deepEqual(hooks.map((entry) => entry.matcher), ["Edit|MultiEdit|Write|NotebookEdit|Bash|mcp__open-design__.*", "Write|mcp__playwright__.*"]);
        assert.match(hooks[1].hooks[0].command, /hooks\/throwaway-guard\.mjs/u);
    });

    it("adds the upstream's scripts only where there's an upstream", () => {
        assert.ok(!("contracts:drift" in mergedScripts({}, config, false).manifest.scripts));
        assert.ok("contracts:drift" in mergedScripts({}, { ...config, upstream: { name: "orders" } }, false).manifest.scripts);
    });

    it("leaves a project's setup passing the agents and scripts checks", () => {
        const root = scratch();

        cpSync(standardRoot, join(root, ".standards"), { recursive: true, filter: (path) => !path.includes("node_modules") });
        put(root, "package.json", JSON.stringify({ name: "sample" }));
        setUp(root, config, { packageManager: "pnpm@9.15.9" });

        assert.deepEqual(checks.agents({ root, config }), []);
        assert.deepEqual(checks.scripts({ root, config, standardRoot }), []);
        rmSync(root, { recursive: true });
    });
});

describe("the design harness", () => {
    const project = { root: "/work/app", config };
    const craftReads = coreCrafts.map((rule, at) => ({ id: `c${String(at)}`, name: "Read", input: { file_path: join(craftFolder, rule) }, ok: true, text: "" }));
    const opened = [
        { id: "a", name: "mcp__open-design__list_skills", input: {}, ok: true, text: "" },
        { id: "b", name: "Bash", input: { command: "pnpm design:harness open" }, ok: true, text: "" },
        ...craftReads,
    ];
    const designEdit = { id: "d", name: "Edit", input: { file_path: "/work/app/app/features/invoices/InvoicesPage.vue" }, ok: true, text: "" };

    it("knows a design change, a concept, a hand-over and the critic's close", () => {
        assert.equal(callKind("Edit", { file_path: "/work/app/app/components/ui/AppButton.vue" }, project), "design");
        assert.equal(callKind("Write", { file_path: "/work/app/app/assets/scss/theme.scss" }, project), "design");
        assert.equal(callKind("Write", { file_path: "/work/app/design/reviews/V1.md" }, project), "");
        assert.equal(callKind("Write", { file_path: "/work/app/design/lessons.md" }, project), "");
        assert.equal(callKind("Write", { file_path: "/work/app/design/explorations/concepts/a/index.html" }, project), "concept");
        assert.equal(callKind("Write", { file_path: "/work/app/docs/completion/v1.html" }, project), "completion");
        assert.equal(callKind("Edit", { file_path: "/work/app/docs/tasks.md", new_string: "Requires approval" }, project), "status");
        assert.equal(callKind("Bash", { command: "sed -i '' 's/a/b/' app/features/x/XPage.vue" }, project), "design");
        assert.equal(callKind("Bash", { command: "grep -n 'x' app/features/x/XPage.vue" }, project), "");
        assert.equal(callKind("Bash", { command: "pnpm critique:clock ready V1 --last" }, project), "close");
        assert.equal(callKind("Bash", { command: "sed -i '' 's/a/b/' /work/app/app/features/x/XPage.vue" }, project), "design");
        assert.equal(callKind("Bash", { command: "sed -i '' 's/a/b/' /work/other/app/features/x/XPage.vue" }, project), "");
        assert.equal(callKind("Bash", { command: "cd /work/other && cat x > app/components/ui/AppButton.vue" }, project), "");
        assert.equal(callKind("Bash", { command: "cd /work/app && cat x > app/components/ui/AppButton.vue" }, project), "design");
        assert.equal(callKind("Bash", { command: "cd /work/other && cat x > /work/app/design/screens/A.stories.ts" }, project), "design");
        assert.equal(callKind("Bash", { command: "cd /work/other && cat x >/work/other/design/screens/A.stories.ts" }, project), "");
        assert.equal(callKind("Edit", { file_path: "/work/app/server/api/x.ts" }, project), "");
        assert.ok(designPaths(config).file.test("design/screens/Invoices.stories.ts"));
    });

    it("counts a step only when nothing after it hides its exit status", () => {
        assert.ok(ranWhole({ name: "Bash", ok: true, input: { command: "pnpm gate:fast" } }, /\bgate:fast\b/u));
        assert.ok(!ranWhole({ name: "Bash", ok: true, input: { command: "pnpm gate:fast | tail -5" } }, /\bgate:fast\b/u));
        assert.ok(!ranWhole({ name: "Bash", ok: true, input: { command: "pnpm gate:fast || true" } }, /\bgate:fast\b/u));
    });

    it("refuses a design change until the harness is open, then allows it", () => {
        assert.ok(missingToOpen([]).length > 0);
        assert.deepEqual(missingToOpen(opened), []);

        const input = { tool_name: "Edit", tool_input: designEdit.input };

        assert.notEqual(guardDecision(input, project, [], true), null);
        assert.equal(guardDecision(input, project, opened, true), null);
    });

    it("refuses a hand-over until the loop is done since the last change", () => {
        const done = [
            ...opened,
            designEdit,
            { id: "l", name: "Bash", input: { command: "pnpm design:harness look screens-invoices--default" }, ok: true, text: "image: /tmp/a.png" },
            { id: "r", name: "Read", input: { file_path: "/tmp/a.png" }, ok: true, text: "" },
            { id: "u", name: "Bash", input: { command: "pnpm audit:stories --filter screens-invoices" }, ok: true, text: "" },
            { id: "g", name: "Bash", input: { command: "pnpm gate:fast" }, ok: true, text: "" },
            { id: "k", name: "Bash", input: { command: "pnpm critique:clock ready V1 --last" }, ok: true, text: "" },
        ];
        const handOver = { tool_name: "Write", tool_input: { file_path: "/work/app/docs/completion/v1.html" } };

        assert.ok(missingToHandOver([...opened, designEdit], "completion", project).length >= 4);
        assert.deepEqual(missingToHandOver(done, "completion", project), []);

        const changedAudit = done.map((call) => (call.id === "u" ? { ...call, input: { command: "pnpm audit:stories --changed" } } : call));

        assert.deepEqual(missingToHandOver(changedAudit, "completion", project), []);
        assert.notEqual(guardDecision(handOver, project, [...opened, designEdit], true), null);
        assert.equal(guardDecision(handOver, project, done, true), null);
        assert.equal(guardDecision(handOver, project, [{ ...designEdit, ok: false }], true), null);
    });

    it("keeps OpenDesign read-only outside an exploration, and always refuses deleting a project", () => {
        assert.equal(openDesignToolRefusal("mcp__open-design__list_skills", []), "");
        assert.notEqual(openDesignToolRefusal("mcp__open-design__start_run", []), "");

        const creator = [{ name: "Skill", input: { skill: "open-design-creator" }, ok: true }];

        assert.equal(openDesignToolRefusal("mcp__open-design__start_run", creator), "");
        assert.notEqual(openDesignToolRefusal("mcp__open-design__delete_project", creator), "");
    });

    it("applies DPR-1's one exception only to a project with layouts and parts to reuse", () => {
        const empty = scratch();
        const reusing = scratch();
        const input = { tool_name: "Edit", tool_input: { file_path: join(reusing, "app/features/x/XPage.vue") } };

        put(reusing, "app/layouts/default.vue", "");
        put(reusing, "app/components/ui/AppButton.vue", "");
        assert.equal(harnessMode(empty, false), "install");
        assert.equal(harnessMode(reusing, false), "reuse");
        assert.equal(harnessMode(reusing, true), "open-design");
        assert.equal(guardDecision(input, { root: reusing, config }, [], false), null);
        assert.notEqual(guardDecision({ ...input, tool_input: { file_path: join(empty, "app/features/x/XPage.vue") } }, { root: empty, config }, [], false), null);
        rmSync(empty, { recursive: true });
        rmSync(reusing, { recursive: true });
    });

    it("records harness use and says what a session still owes before `ready`", () => {
        const calls = [
            { ...harnessCallOf("mcp__open-design__list_skills", {}), at: 1 },
            ...coreCrafts.map((rule) => ({ ...harnessCallOf("Read", { file_path: join(craftFolder, rule) }), at: 1 })),
            { ...harnessCallOf("mcp__playwright__browser_navigate", { url: "http://localhost:6006/iframe.html?id=a&globals=theme:dark" }), at: 2 },
            { ...harnessCallOf("mcp__playwright__browser_resize", { width: 375 }), at: 2 },
        ];

        assert.equal(harnessCallOf("Bash", {}), null);
        assert.deepEqual(harnessShortfallOf(harnessUseOf(calls, 0), true), []);
        assert.equal(harnessShortfallOf(harnessUseOf([], 0), true).length, 5);
        assert.equal(harnessShortfallOf(harnessUseOf([], 0), false).length, 3);
    });
});

describe("the story audit", () => {
    const entries = Array.from({ length: 120 }, (_, at) => ({ id: `screens-a--s${String(at)}`, title: "Screens/A", type: "story" }));

    it("refuses without --filter, past a hundred stories, and --all without the owner's words", () => {
        assert.ok("refusal" in auditScope({ entries, filters: [], all: false, because: "" }));
        assert.ok("refusal" in auditScope({ entries, filters: ["screens-a"], all: false, because: "" }));
        assert.ok("refusal" in auditScope({ entries, filters: [], all: true, because: " " }));
        assert.equal(auditScope({ entries, filters: ["screens-a--s1"], all: false, because: "" }).stories?.length, 31);
    });

    it("narrows by tags, and fails on any problem", () => {
        assert.ok(!inScope({ tags: ["audit:desktop"] }, 390));
        assert.ok(inScope({ tags: ["audit:desktop"] }, 1024));
        assert.deepEqual(problemsOf({ play: "success", drawn: true, theme: "light", appliedTheme: "light", horizontalOverflow: 0 }), []);
        assert.deepEqual(problemsOf({ play: "success", drawn: true, theme: "dark", appliedTheme: "light", horizontalOverflow: 3 }), ["theme=light", "overflow 3px"]);
    });
});

/** @returns A project with a part's, a shared part's, a screen's and a foundation page's story files. */
function storyProject() {
    const root = scratch();

    put(root, "app/components/ui/AppButton.vue", "<template><button /></template>");
    put(root, "app/components/ui/AppButton.stories.ts", "import AppButton from \"./AppButton.vue\";\n");
    put(root, "app/components/ui/AppCard.vue", "<template><div /></template>");
    put(root, "app/components/ui/AppCard.stories.ts", "import AppCard from \"~/components/ui/AppCard.vue\";\n");
    put(root, "app/features/orders/OrdersPage.vue", "<template><p /></template>");
    put(root, "app/features/orders/OrdersPage.stories.ts", "import OrdersPage from \"./OrdersPage\";\n");
    put(root, "stories/Colour.stories.ts", "export default { title: \"Foundations/Colour\" };\n");

    return root;
}

const storyEntries = [
    { type: "story", id: "ui-button--primary", title: "UI/Button", importPath: "./app/components/ui/AppButton.stories.ts" },
    { type: "story", id: "ui-card--plain", title: "UI/Card", importPath: "./app/components/ui/AppCard.stories.ts" },
    { type: "story", id: "screens-orders--list", title: "Screens/Orders", importPath: "./app/features/orders/OrdersPage.stories.ts" },
    { type: "story", id: "foundations-colour--roles", title: "Foundations/Colour", importPath: "./stories/Colour.stories.ts" },
    { type: "docs", id: "ui-button--docs", title: "UI/Button", importPath: "./app/components/ui/AppButton.stories.ts" },
];

describe("what a check covers", () => {
    it("finds the stories of what a change touched: a story file, what it imports, the foundation pages for the tokens", () => {
        const root = storyProject();
        const ids = (files) => storiesOfFiles({ root, entries: storyEntries, files, config }).map((entry) => entry.id);

        assert.deepEqual(ids(["app/components/ui/AppButton.vue"]), ["ui-button--primary"]);
        assert.deepEqual(ids(["app/components/ui/AppCard.vue"]), ["ui-card--plain"]);
        assert.deepEqual(ids(["app/features/orders/OrdersPage.vue"]), ["screens-orders--list"]);
        assert.deepEqual(ids(["app/features/orders/OrdersPage.stories.ts"]), ["screens-orders--list"]);
        assert.deepEqual(ids(["design/tokens/semantic.tokens.json"]), ["foundations-colour--roles"]);
        assert.deepEqual(ids(["server/api/orders.ts"]), []);
        rmSync(root, { recursive: true });
    });

    it("refuses a check with no scope and every story without the owner's words; takes what changed and what's named", () => {
        const changed = [storyEntries[0]];
        const ids = (scope) => scope.stories?.map((entry) => entry.id);

        assert.match(checkScope({ entries: storyEntries }).refusal ?? "", /^Check only what you changed \(IMP-18\)/u);
        assert.match(checkScope({ entries: storyEntries, all: true }).refusal ?? "", /only when the owner asks for it/u);
        assert.equal(checkScope({ entries: storyEntries, all: true, because: "check every story before the release" }).stories?.length, 4);
        assert.deepEqual(ids(checkScope({ entries: storyEntries, changed })), ["ui-button--primary"]);
        assert.deepEqual(ids(checkScope({ entries: storyEntries, changed: [] })), []);
        assert.deepEqual(ids(checkScope({ entries: storyEntries, filters: ["UI/Card"], changed })), ["ui-card--plain", "ui-button--primary"]);
        assert.match(checkScope({ entries: storyEntries, filters: ["nothing"] }).refusal ?? "", /matches no story/u);
        assert.equal(scopeRefusal({ changed: true }), undefined);
        assert.equal(scopeRefusal({ filters: ["UI/Card"] }), undefined);
        assert.notEqual(scopeRefusal({ all: true, because: "" }), undefined);
    });

    it("re-checks only what failed and what changed since the last round, and refuses a re-check that reaches further", () => {
        const root = storyProject();
        const first = fingerprintOf(root, storyEntries, config);

        recordRound(root, "visual", { stories: ["ui-button--primary", "ui-card--plain"], failed: ["ui-card--plain"], fingerprint: first });

        const last = lastRound(root, "visual");
        const ids = (stories) => stories.map((entry) => entry.id);

        assert.ok(existsSync(join(root, "temp/checks/visual.json")));
        assert.deepEqual(ids(changedStories({ root, config, entries: storyEntries, last, fingerprint: first })), ["ui-card--plain"]);
        put(root, "app/features/orders/OrdersPage.vue", "<template><p>changed</p></template>");

        const now = fingerprintOf(root, storyEntries, config);
        const open = changedStories({ root, config, entries: storyEntries, last, fingerprint: now });
        const wider = { root, config, entries: storyEntries, stories: [storyEntries[0]], last, fingerprint: now };

        assert.deepEqual(ids(open), ["ui-card--plain", "screens-orders--list"]);
        assert.equal(roundProblem({ root, config, entries: storyEntries, stories: open, last, fingerprint: now }), undefined);
        assert.match(roundProblem(wider) ?? "", /^IMP-8: .* 1 of these stories did neither \(ui-button--primary\)/u);
        assert.equal(roundProblem({ ...wider, last: undefined }), undefined);
        rmSync(root, { recursive: true });
    });

    it("leaves the stories a round made baselines for open to one comparison against them, then closes them", () => {
        const root = storyProject();
        const fingerprint = fingerprintOf(root, storyEntries, config);
        const ids = (stories) => stories.map((entry) => entry.id);

        recordRound(root, "visual", { stories: ["ui-button--primary"], failed: [], updated: ["ui-button--primary"], fingerprint });

        const updated = lastRound(root, "visual");

        assert.deepEqual(ids(changedStories({ root, config, entries: storyEntries, last: updated, fingerprint })), ["ui-button--primary"]);
        assert.equal(roundProblem({ root, config, entries: storyEntries, stories: [storyEntries[0]], last: updated, fingerprint }), undefined);
        recordRound(root, "visual", { stories: ["ui-button--primary"], failed: [], updated: [], fingerprint });

        const confirmed = lastRound(root, "visual");

        assert.deepEqual(ids(changedStories({ root, config, entries: storyEntries, last: confirmed, fingerprint })), []);
        assert.match(roundProblem({ root, config, entries: storyEntries, stories: [storyEntries[0]], last: confirmed, fingerprint }) ?? "", /^IMP-8: /u);
        rmSync(root, { recursive: true });
    });
});

describe("the work list", () => {
    it("lists the N items first, marks each built, and refuses a list started over one not built", () => {
        const now = "2026-12-22T12:00:00.000Z";
        const { list: started } = workStep(undefined, "start", ["Refund form", "Empty state", "Error copy"], now);

        assert.throws(() => workStep(undefined, "start", [], now), /Name every item/u);
        assert.throws(() => workStep(undefined, "built", ["1"], now), /No work list/u);
        assert.deepEqual(started.items.map((item) => [item.n, item.item, item.built]), [[1, "Refund form", null], [2, "Empty state", null], [3, "Error copy", null]]);
        assert.throws(() => workStep(started, "start", ["Another"], now), /3 items not built/u);

        const { list: grown } = workStep(started, "add", ["Loading state"], now);
        const { list: partly, said } = workStep(grown, "built", ["1", "3"], now);

        assert.equal(grown.items.length, 4);
        assert.equal(said, "2 left to build.");
        assert.throws(() => workStep(partly, "built", ["9"], now), /1 to 4/u);
        assert.deepEqual(listLines(partly).slice(1), ["  1 ✓ Refund form", "  2 · Empty state", "  3 ✓ Error copy", "  4 · Loading state"]);

        const { list: whole, said: done } = workStep(partly, "built", ["all"], now);

        assert.match(done, /^Every item is built/u);
        assert.equal(workStep(whole, "start", ["Fix the empty state's copy"], now).list.items.length, 1);
        assert.throws(() => workStep(partly, "drop", [], now), /Give the reason/u);
        assert.equal(workStep(partly, "drop", ["--because", "The owner stopped the work"], now).list, undefined);
    });

    it("holds every check and hand-over back while an item isn't built, and lets them through once all are", () => {
        const root = scratch();
        const file = join(root, "temp/checks/work.json");
        const { list } = workStep(undefined, "start", ["Refund form", "Empty state"], "2026-12-22T12:00:00.000Z");
        const handOver = { tool_name: "Write", tool_input: { file_path: join(root, "docs/completion/v1.html") } };

        assert.equal(workRefusal(root), undefined);
        put(root, "temp/checks/work.json", JSON.stringify(list));
        assert.deepEqual(workList(root), list);
        assert.match(workRefusal(root) ?? "", /^IMP-8: build every item before checking any\. 2 of 2 on the work list aren't built \(1 Refund form; 2 Empty state\)/u);
        assert.notEqual(guardDecision(handOver, { root, config }, [], true), null);
        writeFileSync(file, JSON.stringify(workStep(list, "built", ["all"], "2026-12-22T13:00:00.000Z").list));
        assert.equal(workRefusal(root), undefined);
        assert.equal(guardDecision(handOver, { root, config }, [], true), null);
        rmSync(root, { recursive: true });
    });
});

describe("throwaway output", () => {
    it("knows throwaway output outside temp/, and leaves what's kept on purpose", () => {
        assert.ok(strayPath("shot.png", config));
        assert.ok(strayPath("app/features/orders/page-2026-12-22.yml", config));
        assert.ok(strayPath("docs/console-errors.log", config));
        assert.ok(!strayPath("temp/playwright/shot.png", config));
        assert.ok(!strayPath("public/logo.png", config));
        assert.ok(!strayPath("tests/visual/baselines/ui-button--primary-theme-light-1440.png", config));
        assert.ok(!strayPath("app/features/orders/OrdersPage.vue", config));
    });

    it("adds temp/ to .gitignore once", () => {
        assert.equal(withTempIgnored("node_modules/\n"), "node_modules/\n# Everything generated and not kept: screenshots, reports, logs, builds (LAY-17)\n/temp/\n");
        assert.equal(withTempIgnored("node_modules\n/temp/\n"), undefined);
        assert.match(withTempIgnored("") ?? "", /^# Everything/u);
    });

    it("refuses a screenshot outside temp/, and a throwaway file written into a tracked folder", () => {
        const root = "/work/app";
        const shot = (filename) => strayWrite(root, config, "mcp__playwright__browser_take_screenshot", { filename });

        assert.match(shot("dialog.png") ?? "", /^LAY-17: dialog\.png is outside temp\//u);
        assert.match(shot("/elsewhere/dialog.png") ?? "", /^LAY-17/u);
        assert.equal(shot("temp/playwright/dialog.png"), undefined);
        assert.equal(strayWrite(root, config, "mcp__playwright__browser_take_screenshot", {}), undefined);
        assert.match(strayWrite(root, config, "Write", { file_path: "/work/app/app/features/orders/console-1.log" }) ?? "", /^LAY-17: app\/features\/orders\/console-1\.log/u);
        assert.equal(strayWrite(root, config, "Write", { file_path: "/work/app/app/features/orders/OrdersPage.vue" }), undefined);
        assert.equal(strayWrite(root, config, "Write", { file_path: "/work/app/temp/notes.log" }), undefined);
    });

    it("checks that git ignores temp/ and tracks no throwaway output", () => {
        const root = scratch();
        const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });

        git("init", "-q");
        put(root, "shot.png", "x");
        git("add", "shot.png");

        const problems = checks.temp({ root, config });

        assert.ok(problems.some((problem) => problem.startsWith("LAY-17: .gitignore doesn't ignore temp/")));
        assert.ok(problems.includes("LAY-17: shot.png is throwaway output tracked by git: untrack it (git rm --cached) and write it under temp/"));
        put(root, ".gitignore", "/temp/\n");
        git("rm", "-q", "--cached", "shot.png");
        assert.deepEqual(checks.temp({ root, config }), []);
        rmSync(root, { recursive: true });
    });
});

describe("the standing critic's clock", () => {
    it("walks a job once, then re-checks its fixes in rounds while each leaves fewer open", () => {
        const state = { seat: null, plans: {} };

        step(state, { command: "ready", plan: "V1", job: "J-1" }, 0);
        assert.deepEqual(queueOf(state), ["V1 J-1: walk it to its end"]);
        assert.throws(() => step(state, { command: "ready", plan: "V1", job: "J-1" }, 0), Refusal);
        step(state, { command: "back", plan: "V1", job: "J-1", rows: 4 }, 0);
        assert.throws(() => step(state, { command: "back", plan: "V1", job: "J-1", rows: 4 }, 0), Refusal);
        step(state, { command: "fixed", plan: "V1", job: "J-1" }, 0);
        assert.deepEqual(queueOf(state), ["V1 J-1: re-check its findings"]);
        assert.match(step(state, { command: "back", plan: "V1", job: "J-1", rows: 1 }, 0), /fewer than the 4 before/u);
        step(state, { command: "fixed", plan: "V1", job: "J-1" }, 0);
        assert.match(step(state, { command: "back", plan: "V1", job: "J-1", rows: 0 }, 0), /holds/u);
        assert.throws(() => step(state, { command: "back", plan: "V1", job: "J-1" }, 0), Refusal);
        assert.throws(() => step(state, { command: "fixed", plan: "V1", job: "J-1" }, 0), Refusal);
    });

    it("sends a round that stops shrinking to the close", () => {
        const state = { seat: null, plans: {} };

        step(state, { command: "ready", plan: "V1", job: "J-1" }, 0);
        step(state, { command: "back", plan: "V1", job: "J-1", rows: 2 }, 0);
        step(state, { command: "fixed", plan: "V1", job: "J-1" }, 0);
        assert.match(step(state, { command: "back", plan: "V1", job: "J-1", rows: 2 }, 0), /they go to the close/u);
        assert.throws(() => step(state, { command: "fixed", plan: "V1", job: "J-1" }, 0), Refusal);
        assert.deepEqual(queueOf(state), []);
    });

    it("times the close: wrap up from minute 20, overdue at 30, then closed and reopened only with the owner's words", () => {
        const state = { seat: null, plans: {} };
        const minute = 60_000;

        step(state, { command: "ready", plan: "V1", last: true }, 0);
        assert.equal(closePhase(state.plans.V1, minutes.wrapUp * minute), "wrap-up");
        assert.equal(noticesOf(state, minutes.loop * minute, true).length, 1);
        step(state, { command: "close", plan: "V1", open: ["one"] }, 31 * minute);
        assert.equal(closePhase(state.plans.V1, 32 * minute), "closed");
        assert.throws(() => step(state, { command: "ready", plan: "V1", last: true }, 33 * minute), Refusal);
        assert.throws(() => step(state, { command: "reopen", plan: "V1", words: "" }, 33 * minute), Refusal);
        step(state, { command: "reopen", plan: "V1", words: "the tabs are wrong" }, 33 * minute);
        assert.equal(state.plans.V1.rounds.length, 1);
    });
});

describe("the lessons", () => {
    it("adds a lesson, sets a feature's state, and checks its rule and detector", () => {
        const added = withLesson(emptyLessons, { words: "sizes all over", title: "Four sizes", rule: "FND-9", detector: "stylelint" }, ["invoices"], "2026-12-19");
        const lessons = lessonsOf(added);

        assert.equal(lessons[0]?.id, "L-1");
        assert.equal(lessons[0]?.areas[0]?.state, "unchecked");

        const set = withArea(added, "L-1", "invoices", "fixed", "the head");

        assert.equal(lessonsOf(set)[0]?.areas[0]?.state, "fixed");
        assert.deepEqual(lessonProblems(set, new Set(["FND-9"])), []);
        assert.equal(lessonProblems(set, new Set()).length, 1);
        assert.deepEqual(inboxOf(emptyLessons), []);
    });
});

describe("parity and the inventory", () => {
    it("reads a part's props, events and slots, and their differences", () => {
        const ours = surfaceOf("<script setup lang=\"ts\">\ndefineProps<{ label: string; onClick?: () => void; size?: \"s\" | \"m\" }>();\nconst emit = defineEmits<{ (e: \"press\"): void }>();\n</script>\n<template><button><slot /><slot name=\"icon\" /></button></template>");

        assert.deepEqual(ours, { props: ["label", "onClick", "size"], events: ["press"], slots: ["default", "icon"] });
        assert.deepEqual(differencesOf(ours, { props: ["label", "size", "tone"], events: ["press"], slots: ["default", "icon"] }), ["props missing: tone", "props added: onClick"]);
    });

    it("ranks an entry by the words its name holds", () => {
        assert.deepEqual(wordsOf("AppSideSheet"), ["app", "side", "sheet"]);
        assert.ok(scoreOf({ name: "AppSideSheet", description: "" }, ["sheet"]) > scoreOf({ name: "AppDialog", description: "a sheet-like" }, ["sheet"]));
    });

    it("puts the folder's ports into a command", () => {
        assert.deepEqual(withPorts(["-p", "{storybook}"], { nuxt: 1, storybook: 2, e2e: 3, visual: 4 }), ["-p", "2"]);
        assert.deepEqual(withPorts(["{visual}"], { nuxt: 1, storybook: 2, e2e: 3, visual: 4 }), ["4"]);
    });
});

describe("the hooks and launchers exist where the settings point", () => {
    it("ships every hook, launcher and skill setup wires", () => {
        for (const path of ["hooks/lessons-at-start.mjs", "hooks/design-guard.mjs", "hooks/throwaway-guard.mjs", "hooks/after-edit.mjs", "hooks/harness-use.mjs", "hooks/before-stop.mjs", "tools/mcp/open-design.mjs", "tools/mcp/playwright.mjs", "skills/open-design/SKILL.md", "skills/open-design-creator/SKILL.md", "skills/critique/SKILL.md", "skills/patterns/SKILL.md"]) {
            assert.ok(readFileSync(join(here, "..", path), "utf8").length > 0, path);
        }
    });
});
