import { Button } from "../button/Button";
import { Dialog } from "./Dialog";

// Окно подтверждения опасного действия: заголовок называет действие, children — пояснение.
// Esc и «Отмена» вызывают onCancel, кнопка подтверждения (danger) — onConfirm.
export function ConfirmDialog({ title, confirmLabel, onConfirm, onCancel, children }) {
    return (
        <Dialog
            title={title}
            onClose={onCancel}
            footer={
                <>
                    <Button variant="ghost" onClick={onCancel}>Отмена</Button>
                    <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
                </>
            }
        >
            {children}
        </Dialog>
    );
}
