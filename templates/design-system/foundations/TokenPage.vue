<template>
    <article class="token-page">
        <h1 class="token-page__title">
            {{ name }}
        </h1>
        <p
            v-if="groups.length === 0"
            class="token-page__note"
        >
            No {{ categories.join(" or ") }} token yet: each is decided from the brief, by the foundation's method.
        </p>
        <button
            v-if="hasMotion"
            class="token-page__play"
            type="button"
            @click="play"
        >
            Play the motion
        </button>
        <section
            v-for="group in groups"
            :key="group.tier"
            class="token-page__group"
        >
            <h2 class="token-page__heading">
                {{ group.heading }}
            </h2>
            <table class="token-page__table">
                <thead>
                    <tr>
                        <th
                            class="token-page__column"
                            scope="col"
                        >
                            Token
                        </th>
                        <th
                            class="token-page__column"
                            scope="col"
                        >
                            Job
                        </th>
                        <th
                            class="token-page__column"
                            scope="col"
                        >
                            Specimen
                        </th>
                        <th
                            v-for="key in group.columns"
                            :key="key"
                            class="token-page__column"
                            scope="col"
                        >
                            {{ key }}
                        </th>
                        <th
                            class="token-page__column"
                            scope="col"
                        >
                            Computed here
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="token in group.tokens"
                        :key="token.path"
                    >
                        <td class="token-page__cell">
                            <code class="token-page__code token-page__code--name">{{ token.path }}</code>
                            <code class="token-page__code token-page__code--quiet">{{ token.property }}</code>
                        </td>
                        <td class="token-page__cell token-page__cell--job">
                            {{ jobOf(token) }}
                        </td>
                        <td class="token-page__cell">
                            <span
                                class="token-page__specimen"
                                :class="classesOf(token)"
                                :style="styleOf(token)"
                            >{{ sampleOf(token) }}</span>
                        </td>
                        <td
                            v-for="key in group.columns"
                            :key="key"
                            class="token-page__cell"
                        >
                            <code
                                v-if="token.values[key]?.refers"
                                class="token-page__code token-page__code--quiet"
                            >{{ token.values[key]?.refers }}</code>
                            <code class="token-page__code">{{ valueOf(token.values[key]) }}</code>
                        </td>
                        <td class="token-page__cell">
                            <code class="token-page__code">{{ computedValues[token.property] ?? "" }}</code>
                        </td>
                    </tr>
                </tbody>
            </table>
        </section>
    </article>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

import system from "{{tokensJson}}";

type TokenValue = {
    refers?: string;
    css: string;
    resolved: string | null;
};

type Token = {
    path: string;
    property: string;
    tier: string;
    category: string;
    type: string | null;
    description: string | null;
    deprecated: boolean | string;
    values: Record<string, TokenValue | undefined>;
};

const props = defineProps<{
    name: string;
    categories: string[];
}>();

const tokens = system.tokens as unknown as Token[];
const permutations = system.permutations as unknown as string[];
const headings: Record<string, string> = {
    semantic: "Semantic tokens: what styles read",
    component: "Component tokens: a part's own",
    primitive: "Primitives: read by tokens only",
};
const sample = "Sphinx of black quartz, judge my vow. 0123456789";
const moved = ref(false);
const computedValues = ref<Record<string, string>>({});
const shown = computed(() => {
    return tokens.filter((token) => props.categories.includes(token.category));
});
const groups = computed(() => {
    const tiers = ["semantic", "component", "primitive"];

    return tiers.map((tier) => {
        const inTier = shown.value.filter((token) => token.tier === tier);

        return {
            tier,
            heading: headings[tier] ?? tier,
            tokens: inTier,
            columns: columnsOf(inTier),
        };
    }).filter((group) => group.tokens.length > 0);
});
const hasMotion = computed(() => {
    return shown.value.some((token) => ["duration", "cubicBezier", "transition"].includes(token.type ?? ""));
});

/** @returns The contexts worth a column: the default, and each where one of the tokens comes to something else. */
function columnsOf(group: Token[]): string[] {
    const [first, ...others] = permutations;
    const changed = others.filter((key) => {
        return group.some((token) => valueOf(token.values[key]) !== valueOf(token.values[first ?? ""]));
    });

    return first === undefined ? [] : [first, ...changed];
}

/** @returns What a token comes to in a context, its references followed. */
function valueOf(value: TokenValue | undefined): string {
    return value === undefined ? "" : value.resolved ?? value.css;
}

/** @returns The token's job, and its replacement where it's deprecated. */
function jobOf(token: Token): string {
    const job = token.description ?? "";

    return token.deprecated === false ? job : `${job} (deprecated${typeof token.deprecated === "string" ? `: ${token.deprecated}` : ""})`;
}

/** @returns How a token is shown: a swatch, a bar, a box, a line of type, or a dot that moves. */
function specimenOf(token: Token): string {
    const kinds: Record<string, string> = {
        color: "swatch",
        dimension: token.category === "radius" ? "box" : "bar",
        shadow: "box",
        border: "box",
        strokeStyle: "box",
        typography: "type",
        fontFamily: "type",
        fontWeight: "type",
        duration: "motion",
        cubicBezier: "motion",
        transition: "motion",
    };

    return kinds[token.type ?? ""] ?? "value";
}

/** @returns The specimen's classes: its kind, and whether it has moved. */
function classesOf(token: Token): string[] {
    const kind = `token-page__specimen--${specimenOf(token)}`;

    return moved.value ? [kind, "token-page__specimen--moved"] : [kind];
}

/** @returns The specimen's style: the token itself, by its custom property, never its value. */
function styleOf(token: Token): Record<string, string> {
    const value = `var(${token.property})`;
    const styles: Record<string, Record<string, string>> = {
        color: { background: value },
        dimension: token.category === "radius" ? { borderRadius: value } : { inlineSize: value },
        shadow: { boxShadow: value },
        border: { border: value },
        strokeStyle: { borderStyle: value },
        typography: {
            font: value,
            letterSpacing: `var(${token.property}-letter-spacing)`,
        },
        fontFamily: { fontFamily: value },
        fontWeight: { fontWeight: value },
        duration: { transitionDuration: value },
        cubicBezier: { transitionTimingFunction: value },
        transition: { transition: `transform ${value}` },
    };

    return styles[token.type ?? ""] ?? {};
}

/** @returns The words a type specimen shows. */
function sampleOf(token: Token): string {
    return ["typography", "fontFamily", "fontWeight"].includes(token.type ?? "") ? sample : "";
}

/** Reads what the browser computed for every token shown, in the mode the page is in now. */
function read(): void {
    const style = getComputedStyle(document.documentElement);
    const values: Record<string, string> = {};

    for (const token of shown.value) {
        values[token.property] = style.getPropertyValue(token.property).trim();
    }

    computedValues.value = values;
}

/** Moves every motion specimen, and back again on the next press. */
function play(): void {
    moved.value = !moved.value;
}

const observer = new MutationObserver(read);

onMounted(() => {
    read();
    observer.observe(document.documentElement, { attributes: true });
});

onBeforeUnmount(() => {
    observer.disconnect();
});
</script>

<style lang="scss" scoped>
.token-page {
    display: grid;
    gap: var(--{{prefix}}space-gap-section);
    grid-template-columns: minmax(0, 1fr);
    padding: var(--{{prefix}}space-inset-page);
}

.token-page__group {
    overflow-x: auto;
}

.token-page__title {
    color: var(--{{prefix}}color-text-strong);
    font: var(--{{prefix}}typography-title-page);
    letter-spacing: var(--{{prefix}}typography-title-page-letter-spacing);
}

.token-page__heading {
    color: var(--{{prefix}}color-text-strong);
    font: var(--{{prefix}}typography-heading-section);
    letter-spacing: var(--{{prefix}}typography-heading-section-letter-spacing);
    margin-block-end: var(--{{prefix}}space-gap-group);
}

.token-page__note,
.token-page__cell--job {
    color: var(--{{prefix}}color-text-secondary);
}

.token-page__play {
    justify-self: start;
}

.token-page__table {
    border-collapse: collapse;
    inline-size: 100%;
}

.token-page__column {
    border-block-end: var(--{{prefix}}size-border-hairline) solid var(--{{prefix}}color-border-default);
    color: var(--{{prefix}}color-text-secondary);
    font: var(--{{prefix}}typography-caption);
    letter-spacing: var(--{{prefix}}typography-caption-letter-spacing);
    padding: var(--{{prefix}}space-gap-item);
    text-align: start;
}

.token-page__cell {
    border-block-end: var(--{{prefix}}size-border-hairline) solid var(--{{prefix}}color-border-divider);
    padding: var(--{{prefix}}space-gap-item);
    vertical-align: top;
}

.token-page__code {
    display: block;
    font: var(--{{prefix}}typography-code);
    letter-spacing: var(--{{prefix}}typography-code-letter-spacing);
    overflow-wrap: anywhere;
}

.token-page__code--name {
    color: var(--{{prefix}}color-text-strong);
}

.token-page__code--quiet {
    color: var(--{{prefix}}color-text-secondary);
}

.token-page__specimen {
    display: inline-block;
    min-block-size: 1.5rem;
}

.token-page__specimen--swatch,
.token-page__specimen--box {
    block-size: 3rem;
    border: var(--{{prefix}}size-border-hairline) solid var(--{{prefix}}color-border-default);
    inline-size: 3rem;
}

.token-page__specimen--bar {
    background: currentcolor;
    block-size: 0.5rem;
    max-inline-size: 24rem;
}

.token-page__specimen--motion {
    background: currentcolor;
    block-size: 1rem;
    border-radius: 50%;
    inline-size: 1rem;
    transition-property: transform;
}

.token-page__specimen--moved.token-page__specimen--motion {
    transform: translateX(6rem);
}
</style>