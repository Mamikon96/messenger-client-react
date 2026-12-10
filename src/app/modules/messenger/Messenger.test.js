import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import Messenger from "./Messenger";
import { rootReducer } from "../../store";
import * as chatsApi from "../../services/chatsApi";
import { chatRemoved } from "../../reducers/messageEvents";
import { LocationProbe } from "../../../testUtils/LocationProbe";

vi.mock("../../services/chatsApi");
vi.mock("../../services/wsService");
vi.mock("./components/dialog/Dialog", () => ({ default: () => <div>dialog</div> }));

// Раскладка маршрутов как в App: Messenger в общем макете, адреса меняются без его перемонтирования.
const renderAt = (path = "/") => {
    const store = configureStore({ reducer: rootReducer });
    const view = render(
        <Provider store={store}>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route element={<><Messenger /><LocationProbe /></>}>
                        <Route index element={null} />
                        <Route path="chat/:id" element={null} />
                        <Route path="*" element={null} />
                    </Route>
                </Routes>
            </MemoryRouter>
        </Provider>
    );
    return { store, ...view };
};

const teamChat = { id: "g1", type: "group", title: "Team", lastSeq: 0, lastMessage: null, unreadCount: 0 };

afterEach(() => {
    vi.resetAllMocks();
});

test("при показе мессенджера список чатов загружается с сервера", async () => {
    chatsApi.fetchChats.mockResolvedValue([{ id: "g1", type: "group", title: "Team", lastSeq: 0, lastMessage: null, unreadCount: 0 }]);
    renderAt();

    expect(await screen.findByText("Team")).toBeInTheDocument();
    expect(chatsApi.fetchChats).toHaveBeenCalled();
});

const renderMessenger = () => renderAt();

test("размонтирование отменяет незавершённую загрузку списка", () => {
    chatsApi.fetchChats.mockImplementation(() => new Promise(() => {}));
    const { unmount } = renderMessenger();
    const { signal } = chatsApi.fetchChats.mock.calls[0][0];
    expect(signal.aborted).toBe(false);

    unmount();

    expect(signal.aborted).toBe(true);
});

test("«Повторить» загружает список снова, а размонтирование отменяет этот запрос", async () => {
    chatsApi.fetchChats.mockRejectedValueOnce(new Error("network")).mockImplementationOnce(() => new Promise(() => {}));
    const { unmount } = renderMessenger();
    fireEvent.click(await screen.findByRole("button", { name: "Повторить" }));
    expect(chatsApi.fetchChats).toHaveBeenCalledTimes(2);
    const { signal } = chatsApi.fetchChats.mock.calls[1][0];
    expect(signal.aborted).toBe(false);

    unmount();

    expect(signal.aborted).toBe(true);
});

describe("Messenger: адрес чата — источник правды об открытом чате", () => {
    test("/chat/:id: после загрузки списка id из адреса становится активным чатом", async () => {
        chatsApi.fetchChats.mockResolvedValue([teamChat]);
        const { store } = renderAt("/chat/g1");

        await waitFor(() => expect(store.getState().activeChatId).toBe("g1"));
        expect(screen.getByTestId("location")).toHaveTextContent("/chat/g1");
    });

    test("пока список грузится, адрес и активный чат не меняются", async () => {
        chatsApi.fetchChats.mockImplementation(() => new Promise(() => {}));
        const { store } = renderAt("/chat/g1");

        await screen.findByText("Загрузка чатов…");

        expect(store.getState().activeChatId).toBeNull();
        expect(screen.getByTestId("location")).toHaveTextContent("/chat/g1");
    });

    test("чата нет в списке после загрузки — редирект на /, активного чата нет", async () => {
        chatsApi.fetchChats.mockResolvedValue([teamChat]);
        const { store } = renderAt("/chat/nope");

        await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/));
        expect(store.getState().activeChatId).toBeNull();
    });

    test("загрузка списка не удалась — адрес остаётся, редиректа нет", async () => {
        chatsApi.fetchChats.mockRejectedValue(new Error("network"));
        renderAt("/chat/g1");

        await screen.findByRole("button", { name: "Повторить" });

        expect(screen.getByTestId("location")).toHaveTextContent("/chat/g1");
    });

    test("открытый чат удалили (chatRemoved) — адрес меняется на /", async () => {
        chatsApi.fetchChats.mockResolvedValue([teamChat]);
        const { store } = renderAt("/chat/g1");
        await waitFor(() => expect(store.getState().activeChatId).toBe("g1"));

        act(() => {
            store.dispatch(chatRemoved("g1"));
        });

        await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/));
        expect(store.getState().activeChatId).toBeNull();
    });
});
