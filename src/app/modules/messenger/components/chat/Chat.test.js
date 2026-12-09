import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { Chat } from "./Chat";
import { rootReducer } from "../../../../store";
import { fetchChats } from "../../../../reducers/chats";
import { chatSelected } from "../../../../reducers/activeChatId";
import * as chatsApi from "../../../../services/chatsApi";

vi.mock("../../../../services/chatsApi");

const message = { chatId: "d1", seq: 12, senderId: "u2", clientId: "k1", body: "привет", createdAt: "2026-10-15T10:00:00.000Z" };
const direct = { id: "d1", type: "direct", title: null, lastSeq: 12, lastMessage: message, unreadCount: 3, peer: { id: "u2", name: "Bob Marley", avatarUrl: "" } };

const renderChat = async (onClick = vi.fn(), chatDto = direct) => {
    chatsApi.fetchChats.mockResolvedValue([chatDto]);
    const store = configureStore({ reducer: rootReducer });
    await act(() => store.dispatch(fetchChats()));
    const chat = store.getState().chats.entities.d1;
    render(
        <Provider store={store}>
            <Chat chat={chat} onClick={onClick} />
        </Provider>
    );
    return { store, onClick };
};

afterEach(() => {
    vi.resetAllMocks();
});

describe("Chat: карточка чата", () => {
    test("карточка — кнопка с именем, последним сообщением и числом непрочитанных", async () => {
        await renderChat();

        const card = screen.getByRole("button", { name: /^Bob Marley\s*15\.10\.26\s*привет\s*3 непрочитанных$/ });
        expect(card).toHaveTextContent("привет");
        expect(card).toHaveTextContent("3");
    });

    test("показывает аватар собеседника (инициалы)", async () => {
        await renderChat();

        const card = screen.getByRole("button", { name: /Bob Marley/ });
        expect(within(card).getByText("BM")).toBeInTheDocument();
    });

    test("справа от названия — время последнего сообщения: сегодня ЧЧ:ММ", async () => {
        const now = new Date();
        const createdAt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 1).toISOString();
        await renderChat(vi.fn(), { ...direct, lastMessage: { ...message, createdAt } });

        const time = screen.getByText("00:01");
        expect(time).toHaveAttribute("datetime", createdAt);
        expect(time.compareDocumentPosition(screen.getByText("Bob Marley")) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    });

    test("вчерашнее сообщение — «Вчера»", async () => {
        const now = new Date();
        const createdAt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12, 0).toISOString();
        await renderChat(vi.fn(), { ...direct, lastMessage: { ...message, createdAt } });

        expect(screen.getByText("Вчера")).toBeInTheDocument();
    });

    test("чат без сообщений — времени нет", async () => {
        await renderChat(vi.fn(), { ...direct, lastSeq: 0, lastMessage: null, unreadCount: 0 });

        expect(screen.getByRole("button", { name: /^Bob Marley$/ })).toBeInTheDocument();
    });

    test("блока «Members» нет", async () => {
        await renderChat();

        expect(screen.queryByText(/Members/)).not.toBeInTheDocument();
    });

    test("клик по карточке вызывает onClick", async () => {
        const { onClick } = await renderChat();

        fireEvent.click(screen.getByRole("button", { name: /Bob Marley/ }));

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    test("активный чат помечен классом _active и aria-current, неактивный — нет", async () => {
        const { store } = await renderChat();
        const card = screen.getByRole("button", { name: /Bob Marley/ });
        expect(card).not.toHaveClass("_active");
        expect(card).not.toHaveAttribute("aria-current");

        act(() => {
            store.dispatch(chatSelected("d1"));
        });

        expect(card).toHaveClass("_active");
        expect(card).toHaveAttribute("aria-current", "true");
    });
});
