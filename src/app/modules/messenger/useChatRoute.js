import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router";
import { chatSelected } from "../../reducers/activeChatId";
import { selectChatById, selectChatsStatus } from "../../reducers/chats";

// Адрес /chat/:id — источник правды об открытом чате: id из адреса (если такой чат есть в списке) попадает в activeChatId.
// Чата нет в списке после успешной загрузки (чужая ссылка, чат удалён или покинут) — редирект на «/».
export function useChatRoute() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { id } = useParams();
    const loaded = useSelector(selectChatsStatus) === "succeeded";
    const exists = useSelector((state) => id !== undefined && selectChatById(state, id) !== undefined);
    const activeChatId = exists ? id : null;
    const missing = id !== undefined && !exists && loaded;

    useEffect(() => {
        dispatch(chatSelected(activeChatId));
    }, [dispatch, activeChatId]);

    useEffect(() => {
        if (missing) navigate("/", { replace: true });
    }, [missing, navigate]);
}
