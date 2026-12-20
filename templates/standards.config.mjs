// The project's facts (ADO-4): everything the standard's rules and checks read, and nothing else. Every key is
// described in .standards/16-adoption.md (ADO-4); a key left out takes the standard's default.
export default {
    owner: "",
    designSystem: {
        name: "",
        source: "vendor/design-system",
        prefix: "",
        tokenPrefix: "",
    },
    uiPrefix: "App",
    shellPrefix: "Shell",
    themeRoles: {
        file: "app/assets/scss/theme.scss",
        pairs: [],
    },
    upstream: null,
    mocks: null,
    ports: {
        nuxt: 3000,
        storybook: 6006,
        e2e: 3100,
    },
    stores: [],
    outsideLinks: [],
    sessionFolders: ["."],
    greenfield: true,
};