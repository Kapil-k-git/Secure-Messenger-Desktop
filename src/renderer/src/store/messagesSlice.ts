import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { Message } from '../../../shared/types'

export interface MessagesState {
  activeChatId: string | null
  items: Message[]
  status: 'idle' | 'loading' | 'succeeded'
  hasMore: boolean
}

const initialState: MessagesState = {
  activeChatId: null,
  items: [],
  status: 'idle',
  hasMore: true
}

export const fetchMessages = createAsyncThunk(
  'messages/fetch',
  async ({ chatId, beforeTs }: { chatId: string; beforeTs?: number }) => {
    // Returns DESC (newest first)
    const msgs = await window.api.getMessages(chatId, 50, beforeTs)
    // Reverse to get ASC (oldest first) so we can append/prepend efficiently
    return { data: msgs.reverse(), isHistory: !!beforeTs }
  }
)

export const searchInChat = createAsyncThunk(
  'messages/search',
  async ({ chatId, query }: { chatId: string; query: string }) => {
    const msgs = await window.api.searchMessages(chatId, query, 50)
    return msgs.reverse()
  }
)

const messagesSlice = createSlice({
  name: 'messages',
  initialState,
  reducers: {
    setActiveChat: (state, action: PayloadAction<string | null>) => {
      state.activeChatId = action.payload
      state.items = [] // Clear previous
      state.status = 'idle'
      state.hasMore = true
    },
    receiveMessage: (state, action: PayloadAction<Message>) => {
      if (state.activeChatId === action.payload.chatId) {
        state.items.push(action.payload)
      }
    }
  },
  extraReducers: (builder) => {
    builder.addCase(fetchMessages.pending, (state) => {
      state.status = 'loading'
    })
    builder.addCase(fetchMessages.fulfilled, (state, action) => {
      state.status = 'succeeded'
      if (action.payload.isHistory) {
        // Prepend
        state.items = [...action.payload.data, ...state.items]
      } else {
        // Replace (initial load)
        state.items = action.payload.data
      }
      // If we got fewer than 50 messages, we've reached the end
      if (action.payload.data.length < 50) {
        state.hasMore = false
      } else {
        // If it was an initial load, reset hasMore (unless we got < 50, handled above? actually logic needs to be careful)
        // If we got 50, we assume there may be more.
        // If we are prepending, we just keep hasMore as true unless we got < 50.
        // But what if we are reloading the chat?
        if (!action.payload.isHistory && action.payload.data.length === 50) {
           state.hasMore = true
        }
      }
    })
    builder.addCase(searchInChat.fulfilled, (state, action) => {
      state.items = action.payload // Just show search results?
      // "Basic search: search messages ... limit results to 50"
      // UX: Usually jump to message, but for this constrained task, replacing the view is acceptable or showing a filtered list.
      // I'll replace the view.
    })
  }
})

export const { setActiveChat, receiveMessage } = messagesSlice.actions
export default messagesSlice.reducer
