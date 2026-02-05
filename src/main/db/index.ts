import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'
import { createSchema } from './schema'
import { seedData } from './seed'

let db: Database.Database

export function initDB() {
  const dbPath = path.join(app.getPath('userData'), 'secure-messenger.db')
  console.log('Database path:', dbPath)
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  createSchema(db)

  const count = db.prepare('SELECT count(*) as c FROM chats').get() as { c: number }
  if (count.c === 0) {
    seedData(db)
  }
}

export function getDB(): Database.Database {
  if (!db) throw new Error('DB not initialized')
  return db
}
