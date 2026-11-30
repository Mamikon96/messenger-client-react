import { render, screen } from "@testing-library/react";
import { VisuallyHidden } from "./VisuallyHidden";

describe("VisuallyHidden", () => {
    test("рендерит children в элементе с классом visually-hidden", () => {
        render(<VisuallyHidden>Скрытый текст</VisuallyHidden>);

        expect(screen.getByText("Скрытый текст")).toHaveClass("visually-hidden");
    });

    test("по умолчанию span, as меняет тег", () => {
        const { rerender } = render(<VisuallyHidden>Текст</VisuallyHidden>);
        expect(screen.getByText("Текст").tagName).toBe("SPAN");

        rerender(<VisuallyHidden as="p">Текст</VisuallyHidden>);
        expect(screen.getByText("Текст").tagName).toBe("P");
    });

    test("прокидывает остальные props (role) и дополнительный класс", () => {
        render(<VisuallyHidden role="status" className="extra">Найдено: 2</VisuallyHidden>);

        expect(screen.getByRole("status")).toHaveClass("visually-hidden", "extra");
    });
});
