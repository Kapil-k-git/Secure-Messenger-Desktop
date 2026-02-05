import { describe, it, expect, beforeEach } from 'vitest'
import Database from 'better-sqlite3'
import { createSchema } from './schema'
import { saveMessage, getMessages } from './queries'
import { Message } from '../../shared/types'

describe('Database Queries', () => {
  let db: Database.Database

  beforeEach(() => {
    // In-memory DB for testing
    db = new Database(':memory:')
    createSchema(db)
  })

  it('should save and retrieve messages', () => {
    const chatId = 'chat-1'
    const msg: Message = {
      id: 'msg-1',
      chatId,
      ts: Date.now(),
      sender: 'me',
      body: 'Hello World'
    }

    // Insert chat first (FK constraint usually) but schema might be loose
    // Our schema enforces FK: FOREIGN KEY(chatId) REFERENCES chats(id)
    // So we must insert chat
    db.prepare('INSERT INTO chats (id, title, lastMessageAt, unreadCount) VALUES (?, ?, ?, ?)').run(
      chatId,
      'Test Chat',
      Date.now(),
      0
    )

    saveMessage(db, msg)

    const retrieved = getMessages(db, chatId, 10)
    expect(retrieved).toHaveLength(1)
    expect(retrieved[0].body).toBe('Hello World')
    expect(retrieved[0].sender).toBe('me')
  })

  it('should update unread count on new message', () => {
    const chatId = 'chat-2'
    db.prepare('INSERT INTO chats (id, title, lastMessageAt, unreadCount) VALUES (?, ?, ?, ?)').run(
      chatId,
      'Test Chat 2',
      1000,
      0
    )

    const msg: Message = {
      id: 'msg-2',
      chatId,
      ts: 2000,
      sender: 'other',
      body: 'New Msg'
    }

    saveMessage(db, msg)

    const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId) as any
    expect(chat.unreadCount).toBe(1)
    expect(chat.lastMessageAt).toBe(2000)
  })
})
