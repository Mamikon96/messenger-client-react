import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Chat } from "../chat/Chat";
import { Button } from "../../../ui/button/Button";
import { Skeleton } from "../../../ui/skeleton/Skeleton";
import "./Chats.css";
import CreateGroup from "../create-group/CreateGroup";
import PeopleSearch from "../people-search/PeopleSearch";
import { useOpenChat } from "../../useOpenChat";
import { useUserSearch } from "../../useUserSearch";
import { createDirectChat, selectChats, selectChatsStatus, selectPendingUserId } from "../../../../reducers/chats";
import { selectActiveChatId } from "../../../../reducers/activeChatId";

const CREATE_ERRORS = {
    not_found: "Пользователь недоступен",
    failed: "Не удалось открыть чат.",
};

const SKELETON_ROWS = [0, 1, 2, 3, 4];

const WriteIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
);

function Chats({ onRetry }) {
    const chats = useSelector(selectChats);
    const status = useSelector(selectChatsStatus);
    const pendingUserId = useSelector(selectPendingUserId);
    const dispatch = useDispatch();
    const openChat = useOpenChat();
    const activeChatId = useSelector(selectActiveChatId);
    const rows = useRef(new Map());
    const previousChatId = useRef(null);
    const { query, setQuery, results, status: searchStatus } = useUserSearch();
    const [createError, setCreateError] = useState(null);

    // Чат закрыли (кнопка «Назад», системная «Назад») — фокус на его строку в списке.
    useEffect(() => {
        if (activeChatId === null && previousChatId.current !== null) rows.current.get(previousChatId.current)?.focus();
        previousChatId.current = activeChatId;
    }, [activeChatId]);

    const changeQuery = (value) => {
        setCreateError(null);
        setQuery(value);
    };

    const writeTo = (userId) => {
        setCreateError(null);
        dispatch(createDirectChat(userId)).then((result) => {
            if (createDirectChat.fulfilled.match(result)) openChat(result.payload.chat.id);
            if (createDirectChat.rejected.match(result) && !result.meta.aborted && result.payload !== "stale") setCreateError(CREATE_ERRORS[result.payload] ?? CREATE_ERRORS.failed);
        });
    };

    const getAction = (user) => ({
        label: `Написать ${user.name}`,
        icon: <WriteIcon />,
        disabled: pendingUserId !== null && user.id !== pendingUserId,
        busy: user.id === pendingUserId,
        onClick: () => writeTo(user.id),
    });

    const renderContent = () => {
        switch (status) {
            case "failed":
                return (
                    <div className="chats__status" role="alert">
                        <p className="chats__message">Не удалось загрузить чаты.</p>
                        <Button onClick={onRetry}>Повторить</Button>
                    </div>
                );
            case "succeeded":
                return chats.length === 0
                    ? <p className="chats__status" role="status">Чатов пока нет</p>
                    : chats.map((chat) => (
                        <Chat
                            key={chat.id}
                            chat={chat}
                            ref={(node) => {
                                if (node) rows.current.set(chat.id, node);
                                else rows.current.delete(chat.id);
                            }}
                            onClick={() => openChat(chat.id)}
                        ></Chat>
                    ));
            default:
                return (
                    <div className="chats__loading">
                        <p className="chats__status" role="status">Загрузка чатов…</p>
                        {SKELETON_ROWS.map((row) => (
                            <div key={row} className="chats__skeleton">
                                <Skeleton circle width="40px" height="40px" />
                                <div className="chats__skeleton-text">
                                    <Skeleton width="50%" />
                                    <Skeleton width="80%" />
                                </div>
                            </div>
                        ))}
                    </div>
                );
        }
    }

    return (
        <div className="chats">
            <CreateGroup />
            <PeopleSearch
                query={query}
                onQueryChange={changeQuery}
                status={searchStatus}
                results={results}
                getAction={getAction}
                error={createError}
            />
            {renderContent()}
        </div>
    );
}

export default Chats
