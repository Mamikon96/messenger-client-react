import { useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Button } from "../button/Button";
import "./Dialog.css";

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Открытые окна, нижнее первым: клавиши Esc и Tab обрабатывает только верхнее.
// Порядок задаётся порядком layout-эффектов: вложенное окно монтируется только после того, как родительское уже открыто
// (иначе ребёнок попадёт в стопку раньше и Esc закроет не то окно).
const stack = [];

// Модальное окно: role=dialog с именем из title, Esc и кнопка «Закрыть» вызывают onClose. Фокус уходит на первый
// фокусируемый элемент содержимого (иначе на «Закрыть»), Tab не выходит за окно, при закрытии фокус возвращается на прежний элемент.
// initialFocus="title" ставит начальный фокус на заголовок; footer заменяет кнопку «Закрыть». Окна можно открывать стопкой.
export function Dialog({ title, onClose, initialFocus, footer, children }) {
    const titleId = useId();
    const rootRef = useRef(null);
    const closeRef = useRef(onClose);
    const timerRef = useRef(null);
    const titleRef = useRef(null);
    const focusTitle = initialFocus === "title";

    useLayoutEffect(() => {
        closeRef.current = onClose;
    });

    useLayoutEffect(() => {
        const previous = document.activeElement;
        const root = rootRef.current;
        const focusables = () => [...root.querySelectorAll(FOCUSABLE)];
        if (focusTitle) titleRef.current.focus();
        else focusables()[0]?.focus();
        stack.push(root);

        const handleKeyDown = (event) => {
            if (stack[stack.length - 1] !== root) return;
            if (event.key === "Escape") {
                event.preventDefault();
                closeRef.current();
                return;
            }
            if (event.key !== "Tab") return;
            const items = focusables();
            const first = items[0];
            const last = items[items.length - 1];
            const active = document.activeElement;
            if (!root.contains(active)) {
                event.preventDefault();
                first.focus();
            } else if (event.shiftKey && active === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && active === last) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            stack.splice(stack.indexOf(root), 1);
            clearTimeout(timerRef.current);
            previous?.focus?.();
        };
    }, [focusTitle]);

    // Фокус потерян без нового адресата (сфокусированная кнопка стала disabled): остаётся в окне, а не уходит на body.
    // Уход из окна браузера activeElement не меняет, поэтому проверяется фактическое состояние после blur.
    const handleBlur = () => {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            const root = rootRef.current;
            if (root?.isConnected && document.activeElement === document.body) root.focus();
        }, 0);
    };

    return createPortal(
        <div className="ui-dialog__overlay">
            <div className="ui-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={rootRef} tabIndex={-1} onBlur={handleBlur}>
                <h2 className="ui-dialog__title" id={titleId} ref={titleRef} tabIndex={focusTitle ? -1 : undefined}>{title}</h2>
                <div className="ui-dialog__body">{children}</div>
                <div className="ui-dialog__footer">
                    {footer ?? <Button variant="ghost" onClick={() => closeRef.current()}>Закрыть</Button>}
                </div>
            </div>
        </div>,
        document.body
    );
}
