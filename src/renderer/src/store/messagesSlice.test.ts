import { describe, it, expect, vi, beforeEach } from 'vitest'
import messagesReducer, { fetchMessages, setActiveChat, MessagesState } from './messagesSlice'
import { configureStore } from '@reduxjs/toolkit'
import { Message } from '../../../shared/types'

describe('messagesSlice', () => {
    let initialState: MessagesState

  beforeEach(() => {
    initialState = {
      activeChatId: null,
      items: [],
      status: 'idle',
      hasMore: true
    }
  })

  it('should handle initial state', () => {
    expect(messagesReducer(undefined, { type: 'unknown' })).toEqual(initialState)
  })

  it('should reset hasMore when active chat changes', () => {
    const modifiedState: MessagesState = { ...initialState, hasMore: false, activeChatId: 'chat1' }
    const actual = messagesReducer(modifiedState, setActiveChat('chat2'))
    expect(actual.hasMore).toBe(true)
    expect(actual.activeChatId).toBe('chat2')
    expect(actual.items).toEqual([])
  })

  describe('fetchMessages', () => {
    it('should set hasMore to false when fewer than 50 messages are returned', async () => {
       const mockMessages = Array.from({ length: 10 }, (_, i) => ({ id: `${i}`, chatId: 'chat1', body: 'test', ts: i, sender: 'me' } as Message))
       
       // Mock the thunk action payload
       const action = {
         type: fetchMessages.fulfilled.type,
         payload: { data: mockMessages, isHistory: false }
       }
       
       const state = messagesReducer(initialState, action as any)
       expect(state.hasMore).toBe(false)
       expect(state.items).toEqual(mockMessages)
    })

    it('should keep hasMore as true when 50 messages are returned (initial load)', async () => {
      const mockMessages = Array.from({ length: 50 }, (_, i) => ({ id: `${i}`, chatId: 'chat1', body: 'test', ts: i, sender: 'me' } as Message))
      
      const action = {
        type: fetchMessages.fulfilled.type,
        payload: { data: mockMessages, isHistory: false }
      }
      
      const state = messagesReducer(initialState, action as any)
      expect(state.hasMore).toBe(true)
      expect(state.items).toHaveLength(50)
    })

    it('should set hasMore to false when fewer than 50 messages are returned (history load)', async () => {
        const mockMessages = Array.from({ length: 5 }, (_, i) => ({ id: `hist-${i}`, chatId: 'chat1', body: 'test', ts: i, sender: 'me' } as Message))
        
        const action = {
          type: fetchMessages.fulfilled.type,
          payload: { data: mockMessages, isHistory: true }
        }
        
        // Start with some existing messages
        const loadedState: MessagesState = { ...initialState, items: [{id: 'existing', ts: 100} as Message], hasMore: true }
        
        const state = messagesReducer(loadedState, action as any)
        expect(state.hasMore).toBe(false)
        expect(state.items).toHaveLength(6) // 5 new + 1 existing
    })
  })
})
