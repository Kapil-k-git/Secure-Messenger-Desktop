import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { Chat, Message } from '../../../shared/types'

export interface ChatsState {
  items: Chat[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  offset: number
}

const initialState: ChatsState = {
  items: [],
  status: 'idle',
  offset: 0
}

export const fetchChats = createAsyncThunk('chats/fetchChats', async (offset: number) => {
  const result = await window.api.getChats(50, offset)
  return result
})

const chatsSlice = createSlice({
  name: 'chats',
  initialState,
  reducers: {
    handleNewMessage: (state, action: PayloadAction<Message>) => {
      const msg = action.payload
      const index = state.items.findIndex((c) => c.id === msg.chatId)

      let chat: Chat
      if (index !== -1) {
        // Remove from current pos
        chat = state.items[index]
        state.items.splice(index, 1)
        chat.lastMessageAt = msg.ts
        if (msg.sender !== 'me') {
          // Assuming 'me' logic or if open
          // Logic for unread handled in component or thunk usually, but here simple sync:
          // We increment unread. If it's active chat, component handles reset.
          // Ideally we just trust the DB or sync, but for immediate UI feedback:
          chat.unreadCount += 1
        }
      } else {
        // Chat not in validation list? (maybe fetched fresh or ignore)
        // For simulation, we can assume it's one of the known chats but maybe not loaded?
        // If not loaded, we might need to fetch it or just ignore if we only show loaded ones.
        // Let's ignore for now or simpler: do nothing.
        return
      }

      // Move to top
      state.items.unshift(chat)
    },
    markReadInState: (state, action: PayloadAction<string>) => {
      const index = state.items.findIndex((c) => c.id === action.payload)
      if (index !== -1) {
        state.items[index].unreadCount = 0
      }
    }
  },
  extraReducers: (builder) => {
    builder.addCase(fetchChats.fulfilled, (state, action) => {
      // Filter duplicates just in case
      const newItems = action.payload.filter(
        (c) => !state.items.find((existing) => existing.id === c.id)
      )
      state.items.push(...newItems)
      state.offset += newItems.length
      state.status = 'succeeded'
    })
  }
})

export const { handleNewMessage, markReadInState } = chatsSlice.actions
export default chatsSlice.reducer
