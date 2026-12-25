import { standardsStylelint } from "./.standards/lint/stylelint.mjs";
import config from "./standards.config.mjs";

// The standard's style rules (SYS-10, FND-9, DSN-14), from the project's facts.
export default standardsStylelint(config);