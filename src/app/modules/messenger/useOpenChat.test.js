import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useNavigate } from "react-router";
import { useOpenChat } from "./useOpenChat";
import { LocationProbe } from "../../../testUtils/LocationProbe";

const typist = userEvent.setup();

function Harness() {
    const openChat = useOpenChat();
    const navigate = useNavigate();
    return (
        <>
            <button onClick={() => openChat("g1")}>open</button>
            <button onClick={() => navigate(-1)}>back</button>
        </>
    );
}

describe("useOpenChat", () => {
    it("повторное открытие уже открытого чата не добавляет запись в историю: одна «Назад» ведёт на предыдущий экран", async () => {
        render(
            <MemoryRouter initialEntries={["/"]}>
                <Harness />
                <LocationProbe />
            </MemoryRouter>
        );

        await typist.click(screen.getByText("open"));
        await typist.click(screen.getByText("open"));
        expect(screen.getByTestId("location")).toHaveTextContent("/chat/g1");
        await typist.click(screen.getByText("back"));

        expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/);
    });
});
