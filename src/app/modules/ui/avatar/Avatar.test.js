import { fireEvent, render, screen } from "@testing-library/react";
import { Avatar, getInitials, SATURATION, LIGHTNESS } from "./Avatar";

describe("getInitials", () => {
    test.each([
        ["Mock google user", "MG"],
        ["ann", "A"],
        ["  anna  maria  ", "AM"],
        ["", "?"],
        ["😀 Smile", "😀S"],
        [undefined, "?"],
    ])("%j → %s", (name, expected) => {
        expect(getInitials(name)).toBe(expected);
    });
});

describe("Avatar", () => {
    test("с src показывает картинку с alt из имени", () => {
        render(<Avatar src="http://a/b.png" name="Ann" />);
        expect(screen.getByRole("img", { name: "Ann" })).toHaveAttribute("src", "http://a/b.png");
    });

    test("без src показывает инициалы", () => {
        render(<Avatar name="Mock user" />);
        expect(screen.getByText("MU")).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Mock user" })).toBeInTheDocument();
    });

    test("при ошибке загрузки картинки переключается на инициалы", () => {
        render(<Avatar src="http://bad/x.png" name="Ann Lee" />);
        fireEvent.error(screen.getByRole("img", { name: "Ann Lee" }));
        expect(screen.getByText("AL")).toBeInTheDocument();
    });

    test("смена src после ошибки снова пробует картинку", () => {
        const { rerender } = render(<Avatar src="http://bad/x.png" name="Ann" />);
        fireEvent.error(screen.getByRole("img", { name: "Ann" }));
        rerender(<Avatar src="http://good/y.png" name="Ann" />);
        expect(screen.getByRole("img", { name: "Ann" })).toHaveAttribute("src", "http://good/y.png");
    });

    test("цвет фона детерминирован по id и различается у разных id", () => {
        const color = (id) => {
            const { unmount } = render(<Avatar name="X" id={id} />);
            const value = screen.getByRole("img", { name: "X" }).style.backgroundColor;
            unmount();
            return value;
        };
        expect(color("1")).toBe(color("1"));
        expect(color("1")).not.toBe(color("2"));
    });

    test("фон инициалов собран из констант SATURATION и LIGHTNESS", () => {
        const normalize = (value) => {
            const probe = document.createElement("span");
            probe.style.backgroundColor = value;
            return probe.style.backgroundColor;
        };
        render(<Avatar name="X" id="1" />);
        const background = screen.getByRole("img", { name: "X" }).style.backgroundColor;
        // jsdom переводит hsl в rgb, поэтому оттенок неизвестен: цвет обязан входить в палитру всех оттенков при этих константах.
        const palette = Array.from({ length: 360 }, (_, hue) => normalize(`hsl(${hue}, ${SATURATION}%, ${LIGHTNESS}%)`));
        expect(palette).toContain(background);
    });

    test("размер задаётся модификатором", () => {
        render(<Avatar name="A" size="lg" />);
        expect(screen.getByRole("img", { name: "A" })).toHaveClass("avatar", "_lg");
    });
});

describe("цвет фона Avatar", () => {
    // hsl → относительная яркость WCAG.
    const luminanceOfHsl = (h, s, l) => {
        const sat = s / 100;
        const light = l / 100;
        const k = (n) => (n + h / 30) % 12;
        const a = sat * Math.min(light, 1 - light);
        const channel = (n) => {
            const c = light - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
    };

    test("белый текст держит AA (4.5:1) при любом оттенке 0…359", () => {
        for (let hue = 0; hue < 360; hue += 1) {
            const ratio = 1.05 / (luminanceOfHsl(hue, SATURATION, LIGHTNESS) + 0.05);
            expect({ hue, ok: ratio >= 4.5 }).toEqual({ hue, ok: true });
        }
    });
});
