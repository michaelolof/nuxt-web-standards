import { standardsStylelint } from "./.standards/lint/stylelint.mjs";
import config from "./standards.config.mjs";

// The standard's style rules (DSN-7, DSN-11, DSN-12), from the project's facts.
export default standardsStylelint(config);