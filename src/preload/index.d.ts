import { ElectronAPI } from '@electron-toolkit/preload'
import { Chat, Message } from '../shared/types'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getChats: (limit: number, offset: number) => Promise<Chat[]>
      getMessages: (chatId: string, limit: number, beforeTs?: number) => Promise<Message[]>
      searchMessages: (chatId: string, query: string, limit: number) => Promise<Message[]>
      markRead: (chatId: string) => void
      simulateConnectionDrop: () => void
      forceReconnect: () => void
      onNewMessage: (callback: (msg: Message) => void) => () => void
      onConnectionStatus: (callback: (status: string) => void) => () => void
    }
  }
}
