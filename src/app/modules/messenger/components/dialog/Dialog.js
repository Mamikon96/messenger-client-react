import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectAuthUserId } from "../../../../reducers/auth";
import { selectActiveChat } from "../../../../reducers/activeChatId";
import { selectChatHistory, selectChatReadSeq } from "../../../../reducers/chats";
import { loadChatHistory, loadOlderMessages } from "../../../../reducers/chatHistory";
import { draftChanged, selectDraft } from "../../../../reducers/drafts";
import { selectChatOutbox } from "../../../../reducers/outbox";
import { MAX_MESSAGE_LENGTH, messageLength } from "../../../../services/messageLength";
import { formatDayLabel, formatTime, markSeries } from "../../../../services/messageTime";
import { selectUserEntities } from "../../../../reducers/users";
import { retryMessage, selectChatMessages, sendMessage } from "../../../../reducers/messages";
import "./Dialog.css";
import { Button } from "../../../ui/button/Button";
import { Skeleton } from "../../../ui/skeleton/Skeleton";
import { Avatar, avatarHue } from "../../../ui/avatar/Avatar";
import { Input } from "../../../ui/input/Input";
import { IconButton } from "../../../ui/icon-button/IconButton";
import MessageStatus from "./MessageStatus";
import DialogHeader from "./DialogHeader";
import { useReadReceipts } from "../../useReadReceipts";

// Расстояние в пикселях от края ленты, в пределах которого пользователь считается «у края»: у низа — следуем за новыми, у верха — подкачиваем старые.
const EDGE_THRESHOLD = 50;

// Заглушки истории: чередуются чужие и свои «пузыри»; ширина — доля ленты (не больше max-width строки).
const SKELETON_BUBBLES = [
    { own: false, width: "55%" },
    { own: true, width: "40%" },
    { own: false, width: "65%" },
    { own: true, width: "50%" },
    { own: false, width: "35%" },
];

const DownIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 5v14M19 12l-7 7-7-7" />
    </svg>
);

// Seq первого непрочитанного чужого сообщения: идём с конца по загруженным чужим сообщениям (свои в unreadCount не входят).
// Если загружено меньше непрочитанных, берём самое раннее загруженное чужое. Нет непрочитанных — null.
function findFirstUnreadSeq(messages, userId, unreadCount) {
    let seq = null;
    let left = unreadCount;
    for (let index = messages.length - 1; index >= 0 && left > 0; index -= 1) {
        if (messages[index].senderId !== userId) {
            seq = messages[index].seq;
            left -= 1;
        }
    }
    return seq;
}

// Одна строка ленты: разделитель дня (если день начинается здесь), слот аватара (только группа, чужие), пузырь и подпись сбоя под ним.
// Аватар виден у последнего сообщения серии, у остальных слот пуст, чтобы пузыри стояли в одну колонку.
function MessageRow({ mark, own, author, showAuthors, children, caption }) {
    const { item, startsDay, first, last } = mark;
    const failed = item.status === "failed";
    const showAuthor = showAuthors && !own && first && Boolean(author?.name);
    const bubbleClass = `dialog__message${own ? " _own" : ""}${first ? " _first" : ""}${last ? " _last" : ""}${failed ? " _failed" : ""}`;
    return (
        <Fragment>
            {startsDay && (
                <div className="dialog__day" data-testid="day-separator">
                    <time dateTime={item.createdAt}>{formatDayLabel(item.createdAt)}</time>
                </div>
            )}
            <div role="article" className={`dialog__row${own ? " _own" : ""}${first ? " _first" : ""}${last ? " _last" : ""}`}>
                {showAuthors && !own && (
                    <span className="dialog__avatar">
                        {last && <Avatar size="sm" src={author?.avatarUrl} name={author?.name} id={item.senderId} />}
                    </span>
                )}
                <div className="dialog__stack">
                    <div className={bubbleClass}>
                        {showAuthor && (
                            <span className="dialog__message-author" style={{ "--author-hue": avatarHue(item.senderId) }}>{author.name}</span>
                        )}
                        {item.body}
                        <span className="dialog__meta">
                            <time className="dialog__time" dateTime={item.createdAt}>{formatTime(item.createdAt)}</time>
                            {children}
                        </span>
                    </div>
                    {caption}
                </div>
            </div>
        </Fragment>
    );
}

function Dialog() {
    const activeChat = useSelector(selectActiveChat);
    const userId = useSelector(selectAuthUserId);
    const chatId = activeChat?.id;
    const chatMessages = useSelector((state) => selectChatMessages(state, chatId));
    const outbox = useSelector((state) => selectChatOutbox(state, chatId));
    const readSeq = useSelector((state) => selectChatReadSeq(state, chatId));
    const history = useSelector((state) => selectChatHistory(state, chatId));
    const historyStatus = history?.status;
    const olderStatus = history?.olderStatus;
    const hasMore = Boolean(history?.hasMore);
    const users = useSelector(selectUserEntities);
    const dispatch = useDispatch();
    const text = useSelector((state) => selectDraft(state, chatId));
    const inputRef = useRef(null);
    const contentRef = useRef(null);
    const atBottomRef = useRef(true);
    const snapshotRef = useRef(null);
    const emptyRef = useRef(null);
    const hadChatRef = useRef(false);
    const markerRef = useRef(null);
    // Метка «Новые сообщения»: граница замораживается при первой загрузке истории открытого чата и держится, пока чат открыт.
    const [unreadMarker, setUnreadMarker] = useState({ chatId: null, seq: null });
    // Лента не у низа: null — у низа, число — max seq на момент ухода от низа; чужие сообщения после него считаются «пропущенными».
    const [awaySeq, setAwaySeq] = useState(null);

    // Лента — подтверждённые сообщения, затем очередь отправки; серии и границы дней считаются по всему списку.
    const marks = useMemo(() => markSeries([...chatMessages, ...outbox]), [chatMessages, outbox]);

    const hasChat = Boolean(chatId);
    const showAuthors = activeChat?.type === "group";
    const showStatus = hasChat && !activeChat.local;
    const length = messageLength(text.trim());
    const tooLong = length > MAX_MESSAGE_LENGTH;

    const historyReady = activeChat?.local || historyStatus === "succeeded";
    const isEmpty = hasChat && historyReady && chatMessages.length === 0 && outbox.length === 0;

    // Чат потерян (выход из группы, chat.removed): кнопка-триггер размонтирована и фокус ушёл на body — переводим его на заголовок пустого состояния.
    // Фокус в другом поле не трогаем. На ширине <768px `.dialog` скрыт, focus() там не срабатывает.
    useEffect(() => {
        const lost = !document.activeElement || document.activeElement === document.body;
        if (hadChatRef.current && !chatId && lost) emptyRef.current?.focus();
        hadChatRef.current = Boolean(chatId);
    }, [chatId]);

    useEffect(() => {
        if (chatId) dispatch(loadChatHistory(chatId));
    }, [chatId, dispatch]);

    const firstSeq = chatMessages[0]?.seq;
    const lastMessage = chatMessages[chatMessages.length - 1];
    const lastSeq = lastMessage?.seq;
    const lastIsOwn = lastMessage?.senderId === userId;
    const canLoadOlder = historyStatus === "succeeded" && hasMore && olderStatus !== "loading" && olderStatus !== "failed";

    if (historyStatus === "succeeded" && unreadMarker.chatId !== chatId) {
        setUnreadMarker({ chatId, seq: findFirstUnreadSeq(chatMessages, userId, activeChat.unreadCount) });
    }
    const markerSeq = unreadMarker.chatId === chatId ? unreadMarker.seq : null;
    const missedCount = awaySeq === null ? 0 : chatMessages.filter((item) => item.seq > awaySeq && item.senderId !== userId).length;

    const notifyRead = useReadReceipts({ chatId, lastSeq, enabled: hasChat && !activeChat.local && historyStatus === "succeeded", atBottomRef });

    // Позиция ленты после изменения содержимого: вниз — при смене чата, первой загрузке, своём сообщении и если читали у низа;
    // подкачка старых сверху сдвигает scrollTop на добавленную высоту, чтобы прочитанное не уехало.
    useLayoutEffect(() => {
        const content = contentRef.current;
        if (!content) return;
        const prev = snapshotRef.current;
        const count = chatMessages.length;
        const prepended = prev && prev.chatId === chatId && firstSeq < prev.firstSeq;
        const grew = prev && (count > prev.count || outbox.length > prev.outboxCount);
        // Подтверждение отправленного (элемент уходит из outbox, сообщение появляется) не прокручивает: к низу лента ушла при постановке в очередь.
        const own = prev && (outbox.length > prev.outboxCount || (lastSeq > (prev.lastSeq ?? 0) && lastIsOwn && outbox.length >= prev.outboxCount));
        const reset = !prev || prev.chatId !== chatId || prev.historyStatus !== historyStatus;
        if (reset && markerSeq !== null && markerRef.current) {
            // Первая загрузка с непрочитанными: метка наверху окна; если ниже мало содержимого, браузер ограничит прокрутку низом.
            content.scrollTop = markerRef.current.getBoundingClientRect().top - content.getBoundingClientRect().top + content.scrollTop;
            atBottomRef.current = content.scrollHeight - content.scrollTop - content.clientHeight <= EDGE_THRESHOLD;
            setAwaySeq(atBottomRef.current ? null : lastSeq ?? 0);
        } else if (reset || own || (grew && !prepended && atBottomRef.current)) {
            content.scrollTop = content.scrollHeight;
            atBottomRef.current = true;
            setAwaySeq(null);
        } else if (prepended) {
            content.scrollTop += content.scrollHeight - prev.scrollHeight;
        }
        snapshotRef.current = { chatId, historyStatus, firstSeq, lastSeq, count, outboxCount: outbox.length, scrollHeight: content.scrollHeight };
    }, [chatId, historyStatus, firstSeq, lastSeq, lastIsOwn, chatMessages.length, outbox.length, markerSeq]);

    // Лента короче окна не прокручивается, и событие scroll не придёт: подкачиваем, пока история не заполнит окно.
    useEffect(() => {
        const content = contentRef.current;
        if (canLoadOlder && content && content.scrollHeight <= content.clientHeight) dispatch(loadOlderMessages(chatId));
    }, [canLoadOlder, chatId, dispatch]);

    const handleScroll = (event) => {
        const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
        atBottomRef.current = scrollHeight - scrollTop - clientHeight <= EDGE_THRESHOLD;
        setAwaySeq((current) => (atBottomRef.current ? null : current ?? lastSeq ?? 0));
        if (atBottomRef.current) notifyRead();
        if (canLoadOlder && scrollTop <= EDGE_THRESHOLD) dispatch(loadOlderMessages(chatId));
    }

    const scrollToBottom = () => {
        const content = contentRef.current;
        content.scrollTop = content.scrollHeight;
        atBottomRef.current = true;
        setAwaySeq(null);
        notifyRead();
        inputRef.current?.focus();
    }

    // Повтор отправки с клавиатуры: кнопка исчезает вместе со статусом failed, фокус переводим в поле ввода, чтобы он не ушёл на body.
    const retry = (clientId) => {
        dispatch(retryMessage(clientId));
        inputRef.current?.focus();
    }

    const send = () => {
        const trimmed = text.trim();
        if (hasChat && trimmed && userId && !tooLong) {
            dispatch(sendMessage({ chatId, senderId: userId, body: trimmed }));
            dispatch(draftChanged({ chatId, text: "" }));
        }
        inputRef.current?.focus();
    }

    const handleKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            send();
        }
    }

    return (
        <div className="dialog">
            <DialogHeader chatId={chatId} />
            {historyStatus === "loading" && <div className="dialog__status" role="status">Загрузка сообщений…</div>}
            {historyStatus === "failed" && (
                <div className="dialog__status" role="alert">
                    <span>Не удалось загрузить сообщения.</span>
                    <Button onClick={() => dispatch(loadChatHistory(chatId))}>Повторить</Button>
                </div>
            )}
            {olderStatus === "loading" && <div className="dialog__status" role="status">Загрузка старых сообщений…</div>}
            {olderStatus === "failed" && (
                <div className="dialog__status" role="alert">
                    <span>Не удалось загрузить старые сообщения.</span>
                    <Button onClick={() => dispatch(loadOlderMessages(chatId))}>Повторить</Button>
                </div>
            )}
            <div className="dialog__content" role="log" aria-label="Сообщения" aria-busy={historyStatus === "loading"} ref={contentRef} onScroll={handleScroll}>
                {!hasChat && <div className="dialog__status" tabIndex={-1} ref={emptyRef}>Чат не выбран</div>}
                {historyStatus === "loading" && SKELETON_BUBBLES.map(({ own, width }, index) => (
                    <div key={index} className={`dialog__row _skeleton${own ? " _own" : ""}`} style={{ width }}>
                        <Skeleton height="40px" />
                    </div>
                ))}
                {isEmpty && <div className="dialog__status">Сообщений пока нет</div>}
                {marks.map((mark, index) => {
                    const { item } = mark;
                    // Хвост списка после подтверждённых сообщений — очередь отправки.
                    if (index >= chatMessages.length) {
                        const failed = item.status === "failed";
                        const status = <MessageStatus status={item.status} onRetry={() => retry(item.clientId)} />;
                        return (
                            <MessageRow key={item.clientId} mark={mark} own showAuthors={showAuthors} caption={failed ? status : null}>
                                {!failed && status}
                            </MessageRow>
                        );
                    }
                    const own = item.senderId === userId;
                    return (
                        <Fragment key={item.seq}>
                            {item.seq === markerSeq && (
                                <div className="dialog__unread-marker" role="separator" aria-label="Новые сообщения" data-testid="unread-marker" ref={markerRef}>Новые сообщения</div>
                            )}
                            <MessageRow mark={mark} own={own} author={users[item.senderId]} showAuthors={showAuthors}>
                                {showStatus && own && <MessageStatus status={typeof readSeq === "number" && item.seq <= readSeq ? "read" : "sent"} />}
                            </MessageRow>
                        </Fragment>
                    );
                })}
            </div>
            {awaySeq !== null && (
                <IconButton
                    label={missedCount > 0 ? `Вниз, новых сообщений: ${missedCount}` : "Вниз"}
                    className="dialog__scroll-down"
                    onClick={scrollToBottom}
                >
                    <DownIcon />
                    {missedCount > 0 && <span className="dialog__scroll-down-badge" data-testid="scroll-down-badge">{missedCount}</span>}
                </IconButton>
            )}
            <div className="dialog__footer">
                {tooLong && <p id="dialog-counter" className="dialog__counter" role="alert">{length} / {MAX_MESSAGE_LENGTH}</p>}
                <Input
                    multiline
                    ref={inputRef}
                    className="dialog__footer-input"
                    aria-label="Сообщение"
                    value={text}
                    disabled={!hasChat}
                    onChange={(event) => dispatch(draftChanged({ chatId, text: event.target.value }))}
                    onKeyDown={handleKeyDown}
                    aria-invalid={tooLong ? "true" : undefined}
                    aria-describedby={tooLong ? "dialog-counter" : undefined}
                />
                <Button className="dialog__footer-send" disabled={!hasChat} onClick={send}>Send</Button>
            </div>
        </div>
    );
}

export default Dialog;
