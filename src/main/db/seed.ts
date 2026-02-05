import Database from 'better-sqlite3'
import { randomUUID } from 'crypto'

const SAMPLE_TEXTS = [
  'Hello there!',
  'How are you?',
  'Did you see the news?',
  'Meeting at 5?',
  'Please review the PR.',
  "Don't forget to commit.",
  'Secure messenger test.',
  'Lorem ipsum dolor sit amet.',
  'React is cool.',
  'Electron is powerful.',
  'SQLite is fast.',
  'Optimization is key.',
  'Virtualization is smooth.',
  'This is a longer message to test the storage and display capabilities of the secure messenger application.'
]

function randomBody() {
  return SAMPLE_TEXTS[Math.floor(Math.random() * SAMPLE_TEXTS.length)]
}

export function seedData(db: Database.Database) {
  console.log('Seeding database...')
  const insertChat = db.prepare(
    'INSERT INTO chats (id, title, lastMessageAt, unreadCount) VALUES (@id, @title, @lastMessageAt, @unreadCount)'
  )
  const insertMessage = db.prepare(
    'INSERT INTO messages (id, chatId, ts, sender, body) VALUES (@id, @chatId, @ts, @sender, @body)'
  )

  const chats: any[] = []
  const messages: any[] = []

  // 1. Create 200 Chats
  for (let i = 0; i < 200; i++) {
    chats.push({
      id: randomUUID(),
      title: `User ${i + 1}`,
      lastMessageAt: 0,
      unreadCount: 0
    })
  }

  // 2. Create 20,000 Messages
  const now = Date.now()
  for (let i = 0; i < 20000; i++) {
    const chat = chats[Math.floor(Math.random() * chats.length)]
    const ts = now - Math.floor(Math.random() * 1000 * 60 * 60 * 24 * 30) // Random time in last 30 days
    messages.push({
      id: randomUUID(),
      chatId: chat.id,
      ts,
      sender: Math.random() > 0.5 ? 'me' : 'them',
      body: randomBody()
    })
  }

  // 3. Update Chat stats based on messages
  const chatStats = new Map<string, { lastMessageAt: number; unreadCount: number }>()
  for (const m of messages) {
    const stat = chatStats.get(m.chatId) || { lastMessageAt: 0, unreadCount: 0 }
    if (m.ts > stat.lastMessageAt) {
      stat.lastMessageAt = m.ts
    }
    if (m.sender !== 'me') {
      // Randomly mark as read/unread or just count everything from 'them' as unread?
      // Let's make it random for simulation
      if (Math.random() > 0.7) stat.unreadCount++
    }
    chatStats.set(m.chatId, stat)
  }

  // Transaction
  const seedTransaction = db.transaction(() => {
    for (const chat of chats) {
      const stats = chatStats.get(chat.id)
      if (stats) {
        chat.lastMessageAt = stats.lastMessageAt
        chat.unreadCount = stats.unreadCount
      }
      insertChat.run(chat)
    }
    for (const msg of messages) {
      insertMessage.run(msg)
    }
  })

  seedTransaction()
  console.log('Seeding complete.')
}
