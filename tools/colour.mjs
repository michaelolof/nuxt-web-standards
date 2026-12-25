// Colour as the design tokens format writes it (its colour module, 2025.10): measured in sRGB for contrast (FND-4),
// held to sRGB's gamut (FND-2), and written as CSS. The conversions are CSS Color 4's.

/** A 3×3 matrix times a vector of three. */
function times(matrix, vector) {
    return matrix.map((row) => ((row[0] ?? 0) * (vector[0] ?? 0)) + ((row[1] ?? 0) * (vector[1] ?? 0)) + ((row[2] ?? 0) * (vector[2] ?? 0)));
}

const linearSrgbFromXyz65 = [
    [3.240_969_941_904_522_6, -1.537_383_177_570_094, -0.498_610_760_293_003_4],
    [-0.969_243_636_280_879_6, 1.875_967_501_507_720_2, 0.041_555_057_407_175_59],
    [0.055_630_079_696_993_66, -0.203_976_958_888_976_52, 1.056_971_514_242_878_6],
];

const xyz65FromLinearP3 = [
    [0.486_570_948_648_216_2, 0.265_667_693_169_093_06, 0.198_217_285_234_362_5],
    [0.228_974_564_069_748_8, 0.691_738_521_836_506_4, 0.079_286_914_093_745],
    [0, 0.045_113_381_858_902_64, 1.043_944_368_900_976],
];

const xyz65FromXyz50 = [
    [0.955_473_421_488_075, -0.023_098_454_948_764_71, 0.063_259_243_200_570_72],
    [-0.028_369_709_333_863_7, 1.009_995_398_081_304_1, 0.021_041_441_191_917_323],
    [0.012_314_014_864_481_998, -0.020_507_649_298_898_964, 1.330_365_926_242_124],
];

/** D50's white, for CIE Lab. */
const white50 = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585];

/** @returns sRGB's transfer undone: a gamma-encoded channel made linear. */
function linearOf(channel) {
    const size = Math.abs(channel);
    const linear = size <= 0.040_45 ? size / 12.92 : ((size + 0.055) / 1.055) ** 2.4;

    return Math.sign(channel) * linear;
}

/** @returns sRGB's transfer: a linear channel gamma-encoded. */
function encodedOf(channel) {
    const size = Math.abs(channel);
    const encoded = size <= 0.003_130_8 ? size * 12.92 : (1.055 * (size ** (1 / 2.4))) - 0.055;

    return Math.sign(channel) * encoded;
}

/** @returns HSL in sRGB, gamma-encoded. */
function srgbFromHsl(hue, saturation, lightness) {
    const s = saturation / 100;
    const l = lightness / 100;
    const channel = (n) => {
        const k = (n + (hue / 30)) % 12;
        const a = s * Math.min(l, 1 - l);

        return l - (a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    };

    return [channel(0), channel(8), channel(4)];
}

/** @returns HWB in sRGB, gamma-encoded. */
function srgbFromHwb(hue, whiteness, blackness) {
    const w = whiteness / 100;
    const b = blackness / 100;

    if (w + b >= 1) {
        const grey = w / (w + b);

        return [grey, grey, grey];
    }

    return srgbFromHsl(hue, 100, 50).map((channel) => (channel * (1 - w - b)) + w);
}

/** @returns OKLab in linear sRGB. */
function linearFromOklab(lightness, a, b) {
    const l = (lightness + (0.396_337_777_4 * a) + (0.215_803_757_3 * b)) ** 3;
    const m = (lightness - (0.105_561_345_8 * a) - (0.063_854_172_8 * b)) ** 3;
    const s = (lightness - (0.089_484_177_5 * a) - (1.291_485_548 * b)) ** 3;

    return [
        (4.076_741_662_1 * l) - (3.307_711_591_3 * m) + (0.230_969_929_2 * s),
        (-1.268_438_004_6 * l) + (2.609_757_401_1 * m) - (0.341_319_396_5 * s),
        (-0.004_196_086_3 * l) - (0.703_418_614_7 * m) + (1.707_614_701 * s),
    ];
}

/** @returns CIE Lab (D50) in linear sRGB. */
function linearFromLab(lightness, a, b) {
    const kappa = 24_389 / 27;
    const epsilon = 216 / 24_389;
    const fy = (lightness + 16) / 116;
    const fx = (a / 500) + fy;
    const fz = fy - (b / 200);
    const x = fx ** 3 > epsilon ? fx ** 3 : ((116 * fx) - 16) / kappa;
    const y = lightness > kappa * epsilon ? fy ** 3 : lightness / kappa;
    const z = fz ** 3 > epsilon ? fz ** 3 : ((116 * fz) - 16) / kappa;
    const xyz50 = [x * (white50[0] ?? 1), y * (white50[1] ?? 1), z * (white50[2] ?? 1)];

    return times(linearSrgbFromXyz65, times(xyz65FromXyz50, xyz50));
}

/** @returns Polar (lightness, chroma, hue) as rectangular (lightness, a, b). */
function rectangularOf(lightness, chroma, hue) {
    const angle = (hue * Math.PI) / 180;

    return [lightness, chroma * Math.cos(angle), chroma * Math.sin(angle)];
}

/** The colour spaces measured here; the format's others are measured by their `hex` fallback. */
export const measuredSpaces = ["srgb", "srgb-linear", "hsl", "hwb", "lab", "lch", "oklab", "oklch", "display-p3", "xyz-d65", "xyz-d50"];

/** @returns A token colour in linear sRGB, unclamped, or undefined for a space measured only by its hex. */
function linearSrgbOf(value) {
    const [one = 0, two = 0, three = 0] = (value.components ?? []).map((component) => (component === "none" ? 0 : Number(component)));

    switch (value.colorSpace) {
        case "srgb": {
            return [one, two, three].map((channel) => linearOf(channel));
        }

        case "srgb-linear": {
            return [one, two, three];
        }

        case "hsl": {
            return srgbFromHsl(one, two, three).map((channel) => linearOf(channel));
        }

        case "hwb": {
            return srgbFromHwb(one, two, three).map((channel) => linearOf(channel));
        }

        case "display-p3": {
            return times(linearSrgbFromXyz65, times(xyz65FromLinearP3, [one, two, three].map((channel) => linearOf(channel))));
        }

        case "oklab": {
            return linearFromOklab(one, two, three);
        }

        case "oklch": {
            const [lightness, a, b] = rectangularOf(one, two, three);

            return linearFromOklab(lightness ?? 0, a ?? 0, b ?? 0);
        }

        case "lab": {
            return linearFromLab(one, two, three);
        }

        case "lch": {
            const [lightness, a, b] = rectangularOf(one, two, three);

            return linearFromLab(lightness ?? 0, a ?? 0, b ?? 0);
        }

        case "xyz-d65": {
            return times(linearSrgbFromXyz65, [one, two, three]);
        }

        case "xyz-d50": {
            return times(linearSrgbFromXyz65, times(xyz65FromXyz50, [one, two, three]));
        }

        default: {
            return undefined;
        }
    }
}

/** @returns A `#rrggbb` hex's channels, gamma-encoded, or undefined. */
function hexChannels(hex) {
    const found = /^#([0-9a-f]{6})$/iu.exec(String(hex ?? ""));

    if (!found) {
        return undefined;
    }

    const digits = found[1] ?? "";

    return [0, 2, 4].map((at) => Number.parseInt(digits.slice(at, at + 2), 16) / 255);
}

/**
 * @returns A token colour in sRGB: its gamma-encoded channels clamped to the gamut, its alpha, whether it lies inside
 * sRGB, and whether it was measured by its hex. Undefined when it can't be measured at all.
 */
export function srgbOf(value) {
    const alpha = typeof value.alpha === "number" ? value.alpha : 1;
    const linear = linearSrgbOf(value);
    const hex = hexChannels(value.hex);

    if (linear === undefined) {
        return hex === undefined ? undefined : { rgb: hex, alpha, inGamut: true, byHex: true };
    }

    const tolerance = 0.000_5;
    const inGamut = linear.every((channel) => channel >= -tolerance && channel <= 1 + tolerance);

    if (!inGamut && hex !== undefined) {
        return { rgb: hex, alpha, inGamut, byHex: true };
    }

    const rgb = linear.map((channel) => Math.min(1, Math.max(0, encodedOf(channel))));

    return { rgb, alpha, inGamut, byHex: false };
}

/** @returns The relative luminance of gamma-encoded sRGB channels (WCAG 2.2). */
function luminanceOf(rgb) {
    const [r = 0, g = 0, b = 0] = rgb.map((channel) => linearOf(channel));

    return (0.2126 * r) + (0.7152 * g) + (0.0722 * b);
}

/** @returns One colour laid over another: what shows where the upper has alpha. */
function over(upper, lower) {
    return upper.rgb.map((channel, at) => (channel * upper.alpha) + ((lower[at] ?? 0) * (1 - upper.alpha)));
}

/** @returns The contrast ratio of a foreground on its ground, each from srgbOf, the foreground's alpha composited. */
export function contrastBetween(fore, back) {
    const ground = back.alpha < 1 ? over(back, [1, 1, 1]) : back.rgb;
    const shown = fore.alpha < 1 ? over(fore, ground) : fore.rgb;
    const one = luminanceOf(shown);
    const two = luminanceOf(ground);

    return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
}

/** @returns A number for CSS, without float noise. */
function short(number) {
    return String(Number(number.toFixed(6)));
}

/** @returns A component for CSS: `none` kept, a number shortened. */
function componentOf(component, unit = "") {
    return component === "none" ? "none" : `${short(Number(component))}${unit}`;
}

/** @returns A token colour as CSS, in the space it was designed in. */
export function cssColour(value) {
    const components = value.components ?? [];
    const alpha = typeof value.alpha === "number" && value.alpha < 1 ? ` / ${short(value.alpha)}` : "";
    const [one, two, three] = components;

    switch (value.colorSpace) {
        case "srgb": {
            if (alpha === "" && hexChannels(value.hex) !== undefined) {
                return String(value.hex).toLowerCase();
            }

            return `color(srgb ${componentOf(one)} ${componentOf(two)} ${componentOf(three)}${alpha})`;
        }

        case "hsl": {
            return `hsl(${componentOf(one)} ${componentOf(two, "%")} ${componentOf(three, "%")}${alpha})`;
        }

        case "hwb": {
            return `hwb(${componentOf(one)} ${componentOf(two, "%")} ${componentOf(three, "%")}${alpha})`;
        }

        case "lab":
        case "lch":
        case "oklab":
        case "oklch": {
            return `${value.colorSpace}(${componentOf(one)} ${componentOf(two)} ${componentOf(three)}${alpha})`;
        }

        default: {
            return `color(${String(value.colorSpace)} ${componentOf(one)} ${componentOf(two)} ${componentOf(three)}${alpha})`;
        }
    }
}
