import { useState } from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog } from "./Dialog";
import { ConfirmDialog } from "./ConfirmDialog";

const user = userEvent.setup({ advanceTimers: (ms) => { if (vi.isFakeTimers()) vi.advanceTimersByTime(ms); } });

function Host({ onClose = () => {} }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button onClick={() => setOpen(true)}>Открыть</button>
            {open && (
                <Dialog title="Заголовок" onClose={() => { onClose(); setOpen(false); }}>
                    <input aria-label="Поле" />
                    <button>Действие</button>
                </Dialog>
            )}
        </>
    );
}

describe("Dialog", () => {
    test("role=dialog, aria-modal и имя из заголовка", async () => {
        render(<Host />);
        await user.click(screen.getByRole("button", { name: "Открыть" }));

        const dialog = screen.getByRole("dialog", { name: "Заголовок" });
        expect(dialog).toHaveAttribute("aria-modal", "true");
    });

    test("фокус уходит внутрь окна при открытии", async () => {
        render(<Host />);
        await user.click(screen.getByRole("button", { name: "Открыть" }));

        expect(within(screen.getByRole("dialog")).getByRole("textbox", { name: "Поле" })).toHaveFocus();
    });

    test("Esc закрывает окно и возвращает фокус на кнопку-источник", async () => {
        const onClose = vi.fn();
        render(<Host onClose={onClose} />);
        const source = screen.getByRole("button", { name: "Открыть" });
        await user.click(source);

        await user.keyboard("{Escape}");

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(source).toHaveFocus();
    });

    test("кнопка «Закрыть» закрывает окно", async () => {
        const onClose = vi.fn();
        render(<Host onClose={onClose} />);
        await user.click(screen.getByRole("button", { name: "Открыть" }));

        await user.click(screen.getByRole("button", { name: "Закрыть" }));

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    test("Tab не выводит фокус за пределы окна", async () => {
        render(<Host />);
        await user.click(screen.getByRole("button", { name: "Открыть" }));
        const dialog = screen.getByRole("dialog");

        for (let i = 0; i < 6; i += 1) {
            await user.tab();
            expect(within(dialog).getAllByRole("button").concat(within(dialog).getByRole("textbox")).some((el) => el.matches(":focus"))).toBe(true);
        }
        for (let i = 0; i < 6; i += 1) {
            await user.tab({ shift: true });
            expect(within(dialog).getAllByRole("button").concat(within(dialog).getByRole("textbox")).some((el) => el.matches(":focus"))).toBe(true);
        }
    });

    test("фокус не уходит на body, когда сфокусированный элемент потерял фокус без адресата", async () => {
        render(<Host />);
        await user.click(screen.getByRole("button", { name: "Открыть" }));
        const field = screen.getByRole("textbox", { name: "Поле" });

        act(() => field.blur());
        expect(document.body).toHaveFocus();

        await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());
    });

    test("уход из окна браузера (blur без смены activeElement) не уводит фокус из поля", () => {
        vi.useFakeTimers();
        try {
            render(<Host />);
            fireEvent.click(screen.getByRole("button", { name: "Открыть" }));
            const input = screen.getByRole("textbox", { name: "Поле" });
            expect(input).toHaveFocus();

            fireEvent.focusOut(input, { relatedTarget: null });
            act(() => { vi.runAllTimers(); });

            expect(input).toHaveFocus();
        } finally {
            vi.useRealTimers();
        }
    });

    test("перевод фокуса на другой элемент окна не перехватывается", async () => {
        render(<Host />);
        await user.click(screen.getByRole("button", { name: "Открыть" }));
        const dialog = screen.getByRole("dialog");
        const action = within(dialog).getByRole("button", { name: "Действие" });

        await user.click(action);

        expect(action).toHaveFocus();
    });

    test("initialFocus=\"title\": фокус на заголовке (tabIndex=-1), а не на первом элементе", () => {
        render(
            <Dialog title="Заголовок" initialFocus="title" onClose={() => {}}>
                <button>Действие</button>
            </Dialog>
        );

        const heading = screen.getByRole("heading", { name: "Заголовок" });
        expect(heading).toHaveAttribute("tabindex", "-1");
        expect(heading).toHaveFocus();
    });

    test("footer заменяет кнопку «Закрыть»", () => {
        render(
            <Dialog title="Заголовок" onClose={() => {}} footer={<button>Своя</button>}>
                <p>Текст</p>
            </Dialog>
        );

        expect(screen.getByRole("button", { name: "Своя" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Закрыть" })).not.toBeInTheDocument();
    });
});

function StackHost({ onCloseOuter, onCloseInner }) {
    const [inner, setInner] = useState(false);
    return (
        <Dialog title="Нижнее" onClose={onCloseOuter}>
            <button onClick={() => setInner(true)}>Подтвердить</button>
            {inner && (
                <ConfirmDialog title="Верхнее" confirmLabel="Да" onConfirm={() => setInner(false)} onCancel={() => { onCloseInner(); setInner(false); }}>
                    Пояснение
                </ConfirmDialog>
            )}
        </Dialog>
    );
}

describe("Dialog: стопка окон", () => {
    test("Esc закрывает только верхнее окно, нижнее остаётся, фокус возвращается на кнопку-триггер", async () => {
        const onCloseOuter = vi.fn();
        const onCloseInner = vi.fn();
        render(<StackHost onCloseOuter={onCloseOuter} onCloseInner={onCloseInner} />);
        const trigger = screen.getByRole("button", { name: "Подтвердить" });
        await user.click(trigger);

        await user.keyboard("{Escape}");

        expect(onCloseInner).toHaveBeenCalledTimes(1);
        expect(onCloseOuter).not.toHaveBeenCalled();
        expect(screen.queryByRole("dialog", { name: "Верхнее" })).not.toBeInTheDocument();
        expect(screen.getByRole("dialog", { name: "Нижнее" })).toBeInTheDocument();
        expect(trigger).toHaveFocus();
    });

    test("после закрытия верхнего Esc снова закрывает нижнее", async () => {
        const onCloseOuter = vi.fn();
        render(<StackHost onCloseOuter={onCloseOuter} onCloseInner={() => {}} />);
        await user.click(screen.getByRole("button", { name: "Подтвердить" }));
        await user.keyboard("{Escape}");

        await user.keyboard("{Escape}");

        expect(onCloseOuter).toHaveBeenCalledTimes(1);
    });

    test("Tab-ловушка верхнего окна держит фокус в нём", async () => {
        render(<StackHost onCloseOuter={() => {}} onCloseInner={() => {}} />);
        await user.click(screen.getByRole("button", { name: "Подтвердить" }));
        const top = screen.getByRole("dialog", { name: "Верхнее" });

        for (let i = 0; i < 5; i += 1) {
            await user.tab();
            expect(within(top).getAllByRole("button").some((el) => el.matches(":focus"))).toBe(true);
        }
    });
});

describe("ConfirmDialog", () => {
    test("заголовок, пояснение, «Отмена» и кнопка подтверждения", async () => {
        const onConfirm = vi.fn();
        const onCancel = vi.fn();
        render(<ConfirmDialog title="Выйти?" confirmLabel="Выйти" onConfirm={onConfirm} onCancel={onCancel}>Пояснение</ConfirmDialog>);

        const dialog = screen.getByRole("dialog", { name: "Выйти?" });
        expect(within(dialog).getByText("Пояснение")).toBeInTheDocument();
        expect(within(dialog).getByRole("button", { name: "Отмена" })).toHaveFocus();
        expect(within(dialog).queryByRole("button", { name: "Закрыть" })).not.toBeInTheDocument();
        await user.click(within(dialog).getByRole("button", { name: "Выйти" }));
        expect(onConfirm).toHaveBeenCalledTimes(1);
        await user.click(within(dialog).getByRole("button", { name: "Отмена" }));
        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    test("кнопка подтверждения — danger", () => {
        render(<ConfirmDialog title="Выйти?" confirmLabel="Выйти" onConfirm={() => {}} onCancel={() => {}} />);
        expect(screen.getByRole("button", { name: "Выйти" })).toHaveClass("_danger");
    });
});
