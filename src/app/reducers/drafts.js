import { createSlice } from '@reduxjs/toolkit'
import { chatRemoved } from './messageEvents'

// Неотправленный текст поля ввода по id чата: { [chatId]: text }. Пустой текст не хранится.
export const draftsSlice = createSlice({
    name: "drafts",
    initialState: {},
    reducers: {
        draftChanged: (state, action) => {
            const { chatId, text } = action.payload
            if (text) state[chatId] = text
            else delete state[chatId]
        },
    },
    extraReducers: (builder) => {
        builder.addCase(chatRemoved, (state, action) => {
            delete state[action.payload]
        })
    },
})

export const { draftChanged } = draftsSlice.actions

export const selectDraft = (state, chatId) => state.drafts[chatId] ?? ""

export default draftsSlice.reducer
