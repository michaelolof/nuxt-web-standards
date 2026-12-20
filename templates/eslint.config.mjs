import withNuxt from "./.nuxt/eslint.config.mjs";
import { standardsEslint } from "./.standards/lint/eslint.mjs";
import config from "./standards.config.mjs";

// The standard's lint, from the project's facts. A project's own rule goes after it, named in AGENTS.md's own rules
// (ADO-5).
const standards = standardsEslint(config);

export default withNuxt(...standards);