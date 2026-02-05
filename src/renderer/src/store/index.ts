import { configureStore } from '@reduxjs/toolkit'
import chatsReducer from './chatsSlice'
import messagesReducer from './messagesSlice'

export const store = configureStore({
  reducer: {
    chats: chatsReducer,
    messages: messagesReducer
  }
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
