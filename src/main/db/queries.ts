import Database from 'better-sqlite3'
import { Chat, Message } from '../../shared/types'

export function getChats(db: Database.Database, limit: number, offset: number): Chat[] {
  return db
    .prepare('SELECT * FROM chats ORDER BY lastMessageAt DESC LIMIT ? OFFSET ?')
    .all(limit, offset) as Chat[]
}

export function getMessages(
  db: Database.Database,
  chatId: string,
  limit: number,
  beforeTs?: number
): Message[] {
  let query = 'SELECT * FROM messages WHERE chatId = ?'
  const params: any[] = [chatId]

  if (beforeTs) {
    query += ' AND ts < ?'
    params.push(beforeTs)
  }

  query += ' ORDER BY ts DESC LIMIT ?'
  params.push(limit)

  // We return them DESC (newest first), UI will reverse or prepend
  return db.prepare(query).all(...params) as Message[]
}

export function searchMessages(
  db: Database.Database,
  chatId: string,
  queryText: string,
  limit: number
): Message[] {
  // Basic substring search
  return db
    .prepare('SELECT * FROM messages WHERE chatId = ? AND body LIKE ? ORDER BY ts DESC LIMIT ?')
    .all(chatId, `%${queryText}%`, limit) as Message[]
}

export function saveMessage(db: Database.Database, msg: Message) {
  const insert = db.prepare(
    'INSERT INTO messages (id, chatId, ts, sender, body) VALUES (@id, @chatId, @ts, @sender, @body)'
  )
  const updateChat = db.prepare(
    'UPDATE chats SET lastMessageAt = @ts, unreadCount = unreadCount + 1 WHERE id = @chatId'
  )

  const txn = db.transaction(() => {
    insert.run(msg)
    updateChat.run({ ts: msg.ts, chatId: msg.chatId })
  })
  txn()
}

export function markChatRead(db: Database.Database, chatId: string) {
  db.prepare('UPDATE chats SET unreadCount = 0 WHERE id = ?').run(chatId)
}
