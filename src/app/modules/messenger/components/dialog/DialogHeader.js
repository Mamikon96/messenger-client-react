import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import { selectChatById, selectChatMembersCount, selectChatName } from "../../../../reducers/chats";
import { selectUserById } from "../../../../reducers/users";
import { Avatar } from "../../../ui/avatar/Avatar";
import { IconButton } from "../../../ui/icon-button/IconButton";
import GroupManage from "../group-manage/GroupManage";
import InviteMembers from "../invite/InviteMembers";

// «1 участник», «2 участника», «5 участников», «11 участников»: форма по последним цифрам числа.
const membersLabel = (count) => {
    const lastTwo = count % 100;
    const last = count % 10;
    if (lastTwo >= 11 && lastTwo <= 14) return `${count} участников`;
    if (last === 1) return `${count} участник`;
    if (last >= 2 && last <= 4) return `${count} участника`;
    return `${count} участников`;
}

const BackIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
);

// Шапка чата одной строкой: «Назад» (только на узком экране), аватар, название и число участников, действия группы.
function DialogHeader({ chatId }) {
    const navigate = useNavigate();
    const location = useLocation();
    const hasChat = Boolean(chatId);
    const chat = useSelector((state) => selectChatById(state, chatId));
    const name = useSelector((state) => selectChatName(state, chatId));
    const membersCount = useSelector((state) => selectChatMembersCount(state, chatId));
    // У direct аватар — собеседника; у группы своего изображения нет, показываются инициалы названия (как в строке списка).
    const avatarUrl = useSelector((state) => (chat?.peerId ? selectUserById(state, chat.peerId)?.avatarUrl : undefined));

    // Есть предыдущая запись истории приложения — шаг назад; чат открыт по прямой ссылке — на список с заменой записи.
    const goBack = () => {
        if (location.key !== "default") navigate(-1);
        else navigate("/", { replace: true });
    };

    return (
        <div className="dialog__header">
            <IconButton label="Назад" className="dialog__back" onClick={goBack}>
                <BackIcon />
            </IconButton>
            {hasChat && (
                <span aria-hidden="true">
                    <Avatar src={avatarUrl} name={name} id={chat?.peerId ?? chatId} />
                </span>
            )}
            <div className="dialog__header-text">
                <div className="dialog__header-title">{name}</div>
                {membersCount !== null && <div className="dialog__header-meta">{membersLabel(membersCount)}</div>}
            </div>
            {hasChat && <InviteMembers chatId={chatId} />}
            {hasChat && <GroupManage chatId={chatId} />}
        </div>
    );
}

export default DialogHeader;
