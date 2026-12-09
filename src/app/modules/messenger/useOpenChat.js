import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";

// Адрес открытого чата: id кодируется как сегмент пути.
export const chatPath = (chatId) => `/chat/${encodeURIComponent(chatId)}`;

// Открыть чат — перейти на его адрес; activeChatId затем берётся из адреса (useChatRoute).
// Повторное открытие уже открытого чата заменяет запись, а не плодит дубликат в истории.
export function useOpenChat() {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    return useCallback((chatId) => {
        const path = chatPath(chatId);
        navigate(path, { replace: pathname === path });
    }, [navigate, pathname]);
}
