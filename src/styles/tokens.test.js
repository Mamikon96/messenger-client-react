import fs from "fs";
import path from "path";

// Комментарии убираем до разбора, чтобы закомментированное объявление не считалось определённым.
const css = fs.readFileSync(path.join(__dirname, "tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const index = fs.readFileSync(path.join(__dirname, "..", "index.js"), "utf8");

// Токены, которые меняются между темами: у каждой темы свой набор значений.
const THEMED = [
    "--color-bg", "--color-surface", "--color-surface-2",
    "--color-text", "--color-text-muted", "--color-border",
    "--color-accent", "--color-accent-contrast",
    "--color-danger", "--color-danger-contrast", "--color-success", "--color-own-message",
    "--color-surface-3", "--color-chat-bg", "--color-border-input",
    "--color-accent-strong", "--color-accent-soft", "--color-accent-strong-contrast",
    "--color-own-message-text", "--color-own-message-meta", "--color-other-message", "--color-danger-soft", "--color-own-message-failed",
    "--author-name-saturation", "--author-name-lightness",
    "--shadow-xs", "--shadow-sm", "--shadow-md", "--shadow-lg",
];
// Токены, значение которых намеренно одинаково в обеих темах.
const SAME_IN_THEMES = ["--color-own-message", "--color-own-message-text", "--color-accent-strong-contrast"];
// Общие токены: одинаковы в обеих темах.
const SHARED = [
    "--font-family", "--font-size-xs", "--font-size-sm", "--font-size-md", "--font-size-lg", "--font-size-xl-2", "--font-size-xl",
    "--line-height-text", "--line-height-tight", "--font-weight-medium", "--font-weight-semibold",
    "--control-height-md", "--control-height-lg", "--size-card-sm",
    "--space-1", "--space-2", "--space-3", "--space-4", "--space-6", "--space-8",
    "--radius-sm", "--radius-md", "--radius-lg", "--radius-xl", "--radius-bubble", "--radius-bubble-tail", "--radius-full",
    "--duration-fast", "--duration-normal", "--duration-slow", "--easing-out", "--easing-in",
];

// Тело первого блока с данным селектором.
function block(selector) {
    const start = css.indexOf(`${selector} {`);
    if (start === -1) return "";
    return css.slice(start, css.indexOf("}", start));
}

function declared(body, name) {
    return new RegExp(`${name}\\s*:\\s*[^;]+;`).test(body);
}

function value(body, name) {
    return body.match(new RegExp(`${name}\\s*:\\s*([^;]+);`))[1].trim();
}

// Цвет #rrggbb токена: понимает #hex, var(--x) и color-mix(in srgb, var(--a) N%, var(--b)).
function resolveColor(body, name) {
    const raw = value(body, name);
    const mix = raw.match(/^color-mix\(in srgb,\s*var\((--[\w-]+)\)\s+(\d+)%,\s*var\((--[\w-]+)\)\)$/);
    if (mix) {
        const [a, b, share] = [resolveColor(body, mix[1]), resolveColor(body, mix[3]), Number(mix[2]) / 100];
        return `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, "0")).join("")}`;
    }
    const ref = raw.match(/^var\((--[\w-]+)\)$/);
    return ref ? resolveColor(body, ref[1]) : raw;
}

// hsl (h в градусах, s и l в процентах) → #rrggbb.
function hslToHex(h, s, l) {
    const sat = s / 100;
    const light = l / 100;
    const a = sat * Math.min(light, 1 - light);
    const channel = (n) => {
        const k = (n + h / 30) % 12;
        const c = light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(c * 255).toString(16).padStart(2, "0");
    };
    return `#${channel(0)}${channel(8)}${channel(4)}`;
}

// Контраст WCAG 2.x между двумя цветами #rrggbb.
function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

const COLOR_TOKENS = THEMED.filter((name) => name.startsWith("--color-") && !SAME_IN_THEMES.includes(name));
// Пары «текст на фоне», которые обязаны держать AA (4.5:1) в обеих темах.
const AA_PAIRS = [
    ["--color-text", "--color-bg"], ["--color-text", "--color-surface"],
    ["--color-text", "--color-surface-2"],
    ["--color-text-muted", "--color-bg"], ["--color-text-muted", "--color-surface"],
    ["--color-text-muted", "--color-surface-2"],
    ["--color-accent-contrast", "--color-accent"],
    ["--color-accent", "--color-bg"], ["--color-accent", "--color-surface"],
    ["--color-danger-contrast", "--color-danger"],
    ["--color-danger", "--color-bg"], ["--color-danger", "--color-surface"],
    ["--color-success", "--color-bg"], ["--color-success", "--color-surface"],
    ["--color-accent-strong-contrast", "--color-accent-strong"],
    ["--color-own-message-text", "--color-accent-strong"], ["--color-own-message-meta", "--color-accent-strong"],
    ["--color-text", "--color-other-message"], ["--color-text-muted", "--color-other-message"],
    ["--color-text", "--color-surface-3"], ["--color-text-muted", "--color-surface-3"],
    ["--color-text", "--color-chat-bg"], ["--color-text-muted", "--color-chat-bg"],
    ["--color-danger", "--color-danger-soft"],
    ["--color-own-message-text", "--color-own-message-failed"], ["--color-own-message-meta", "--color-own-message-failed"],
    ["--color-danger", "--color-chat-bg"],
];
// Границы полей ввода — небуквенные элементы интерфейса: не менее 3:1 (WCAG 1.4.11).
const BORDER_INPUT_BACKGROUNDS = ["--color-bg", "--color-surface", "--color-surface-2"];
const EXPECTED = {
    "--font-size-xs": "12px", "--font-size-sm": "13px", "--font-size-md": "15px", "--font-size-lg": "17px",
    "--font-size-xl-2": "20px", "--font-size-xl": "28px",
    "--line-height-text": "1.45", "--line-height-tight": "1.25",
    "--font-weight-medium": "500", "--font-weight-semibold": "600",
    "--radius-sm": "8px", "--radius-md": "12px", "--radius-lg": "16px", "--radius-xl": "20px",
    "--radius-bubble": "18px", "--radius-bubble-tail": "6px",
    "--duration-fast": "150ms", "--duration-normal": "220ms", "--duration-slow": "300ms",
    "--easing-out": "cubic-bezier(0.2, 0, 0, 1)", "--easing-in": "cubic-bezier(0.4, 0, 1, 1)",
};

describe("tokens.css", () => {
    const light = block(":root");
    const dark = block('[data-theme="dark"]');

    test.each([...THEMED, ...SHARED])("светлая тема (:root) определяет %s", (name) => {
        expect(declared(light, name)).toBe(true);
    });

    test.each(THEMED)("тёмная тема определяет %s", (name) => {
        expect(declared(dark, name)).toBe(true);
    });

    test.each(COLOR_TOKENS)("значение %s различается между темами", (name) => {
        expect(value(dark, name)).not.toBe(value(light, name));
    });

    test.each([["светлая", light], ["тёмная", dark]])("контраст AA (4.5:1) в теме: %s", (_, body) => {
        AA_PAIRS.forEach(([fg, bg]) => {
            expect({ fg, bg, ratio: contrast(resolveColor(body, fg), resolveColor(body, bg)) >= 4.5 }).toEqual({ fg, bg, ratio: true });
        });
    });

    test.each([["светлая", light], ["тёмная", dark]])("имя автора на --color-other-message держит AA при любом оттенке 0…359 в теме: %s", (_, body) => {
        const saturation = parseFloat(value(body, "--author-name-saturation"));
        const lightness = parseFloat(value(body, "--author-name-lightness"));
        const background = resolveColor(body, "--color-other-message");
        for (let hue = 0; hue < 360; hue += 1) {
            const ok = contrast(hslToHex(hue, saturation, lightness), background) >= 4.5;
            expect({ hue, ok }).toEqual({ hue, ok: true });
        }
    });

    test.each([["светлая", light], ["тёмная", dark]])("граница поля --color-border-input держит 3:1 в теме: %s", (_, body) => {
        BORDER_INPUT_BACKGROUNDS.forEach((bg) => {
            const ratio = contrast(value(body, "--color-border-input"), value(body, bg));
            expect({ bg, ok: ratio >= 3 }).toEqual({ bg, ok: true });
        });
    });

    test.each(Object.entries(EXPECTED))("значение %s = %s", (name, expected) => {
        expect(value(light, name)).toBe(expected);
    });

    test("старые токены --line-height и --easing удалены", () => {
        expect(declared(light, "--line-height")).toBe(false);
        expect(declared(light, "--easing")).toBe(false);
    });

    test("prefers-reduced-motion обнуляет длительности анимаций", () => {
        const media = block("@media (prefers-reduced-motion: reduce)");
        expect(value(media, "--duration-fast")).toBe("0ms");
        expect(value(media, "--duration-normal")).toBe("0ms");
        expect(value(media, "--duration-slow")).toBe("0ms");
    });

    test("токены подключены в src/index.js до остальных стилей", () => {
        const tokens = index.indexOf("./styles/tokens.css");
        expect(tokens).toBeGreaterThan(-1);
        expect(tokens).toBeLessThan(index.indexOf("./index.css"));
    });
});
