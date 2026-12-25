// The project's facts (ADO-4): everything the standard's rules and checks read, and nothing else. Every key is
// described in .standards/20-adoption.md (ADO-4); a key left out takes the standard's default.
//
// The design system is built from the project's own tokens (SYS-4): `pnpm tokens:init` writes its starting files. A
// project that adopts another system instead sets origin "adopted", its copied `source` and component `prefix`, and
// `themeRoles`.
const surfaces = ["semantic.color.surface.page", "semantic.color.surface.raised", "semantic.color.surface.sunken", "semantic.color.surface.overlay", "semantic.color.surface.hover", "semantic.color.surface.selected"];

export default {
    owner: "",
    designSystem: {
        name: "",
        origin: "built",
        tokenPrefix: "",
        modes: {
            theme: {
                attribute: "data-theme",
                media: { dark: "(prefers-color-scheme: dark)" },
                colorScheme: { light: "light", dark: "dark" },
            },
            motion: {
                attribute: "data-motion",
                media: { reduced: "(prefers-reduced-motion: reduce)" },
            },
        },
        complete: {
            theme: ["semantic.color"],
            motion: ["semantic.duration"],
        },
        contrast: [
            {
                fore: "semantic.color.text.strong",
                back: surfaces,
                kind: "text",
            },
            {
                fore: "semantic.color.text.body",
                back: surfaces,
                kind: "text",
            },
            {
                fore: "semantic.color.text.secondary",
                back: surfaces,
                kind: "text",
            },
            {
                fore: "semantic.color.text.link",
                back: surfaces,
                kind: "text",
            },
            { fore: "semantic.color.text.inverse", back: ["semantic.color.surface.inverse"], kind: "text" },
            { fore: "semantic.color.action.primary.text", back: ["semantic.color.action.primary.background", "semantic.color.action.primary.background.hover", "semantic.color.action.primary.background.pressed"], kind: "text" },
            { fore: "semantic.color.action.secondary.text", back: ["semantic.color.action.secondary.background", "semantic.color.action.secondary.background.hover", "semantic.color.action.secondary.background.pressed"], kind: "text" },
            { fore: "semantic.color.action.danger.text", back: ["semantic.color.action.danger.background", "semantic.color.action.danger.background.hover", "semantic.color.action.danger.background.pressed"], kind: "text" },
            { fore: "semantic.color.state.success.text", back: ["semantic.color.state.success.background", "semantic.color.surface.page"], kind: "text" },
            { fore: "semantic.color.state.warning.text", back: ["semantic.color.state.warning.background", "semantic.color.surface.page"], kind: "text" },
            { fore: "semantic.color.state.danger.text", back: ["semantic.color.state.danger.background", "semantic.color.surface.page"], kind: "text" },
            { fore: "semantic.color.state.information.text", back: ["semantic.color.state.information.background", "semantic.color.surface.page"], kind: "text" },
            {
                fore: "semantic.color.border.control",
                back: surfaces,
                kind: "ui",
            },
            {
                fore: "semantic.color.focus.indicator",
                back: surfaces,
                kind: "ui",
            },
        ],
        // How OpenDesign shows the system (SYS-13, SYS-18): its category and surface, a line on it, the craft rules a
        // design on it applies, and which token fills each of OpenDesign's slots. `pnpm design:sync` writes the package.
        openDesign: {
            category: "",
            surface: "web",
            description: "",
            craft: ["typography", "typography-hierarchy", "color", "state-coverage", "laws-of-ux", "accessibility-baseline"],
            slots: {
                "--bg": "semantic.color.surface.page",
                "--surface": "semantic.color.surface.raised",
                "--surface-warm": "semantic.color.surface.sunken",
                "--fg": "semantic.color.text.strong",
                "--fg-2": "semantic.color.text.body",
                "--muted": "semantic.color.text.muted",
                "--meta": "semantic.color.text.secondary",
                "--border": "semantic.color.border.default",
                "--border-soft": "semantic.color.border.divider",
                "--accent": "semantic.color.action.primary.background",
                "--accent-on": "semantic.color.action.primary.text",
                "--accent-hover": "semantic.color.action.primary.background.hover",
                "--accent-active": "semantic.color.action.primary.background.pressed",
                "--success": "semantic.color.state.success.text",
                "--warn": "semantic.color.state.warning.text",
                "--danger": "semantic.color.state.danger.text",
                "--font-display": "semantic.typography.title.page",
                "--font-body": "semantic.typography.body",
                "--font-mono": "semantic.typography.code",
                "--text-xs": "semantic.typography.caption",
                "--text-sm": "semantic.typography.label",
                "--text-base": "semantic.typography.body",
                "--text-xl": "semantic.typography.heading.card",
                "--text-2xl": "semantic.typography.heading.section",
                "--text-3xl": "semantic.typography.title.page",
                "--leading-tight": "semantic.typography.title.page",
                "--leading-body": "semantic.typography.body",
                "--radius-sm": "semantic.radius.control",
                "--radius-md": "semantic.radius.card",
                "--radius-lg": "semantic.radius.dialog",
                "--radius-pill": "semantic.radius.pill",
                "--elev-raised": "semantic.shadow.raised",
                "--motion-fast": "semantic.duration.state",
                "--motion-base": "semantic.duration.expand",
                "--ease-standard": "semantic.easing.move",
            },
        },
    },
    uiPrefix: "App",
    shellPrefix: "Shell",
    upstream: null,
    mocks: null,
    ports: {
        nuxt: 3000,
        storybook: 6006,
        e2e: 3100,
        visual: 6100,
    },
    stores: [],
    outsideLinks: [],
    sessionFolders: ["."],
    // Throwaway output goes in temp/ (LAY-17); these folders keep pictures on purpose.
    temp: {
        kept: ["public", "app/assets", "tests/visual/baselines"],
    },
    greenfield: true,
};