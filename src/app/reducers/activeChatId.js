import { createSlice } from '@reduxjs/toolkit'
import { selectChatById } from './chats'

// Открытый чат определяет адрес (/chat/:id): id попадает сюда единственным путём — useChatRoute в Messenger. Создание и удаление чата меняют адрес, а не это состояние.
export const activeChatIdSlice = createSlice({
    name: "activeChatId",
    initialState: null,
    reducers: {
        chatSelected: (state, action) => action.payload,
    },
})

export const { chatSelected } = activeChatIdSlice.actions

export const selectActiveChatId = (state) => state.activeChatId
export const selectActiveChat = (state) => selectChatById(state, selectActiveChatId(state))

export default activeChatIdSlice.reducer
