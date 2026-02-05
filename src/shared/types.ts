export interface Chat {
  id: string;
  title: string;
  lastMessageAt: number;
  unreadCount: number;
}

export interface Message {
  id: string;
  chatId: string;
  ts: number;
  sender: string;
  body: string;
}

export type ConnectionStatus = 'connected' | 'reconnecting' | 'offline';

export interface SyncEvent {
  chatId: string;
  messageId: string;
  ts: number;
  sender: string;
  body: string;
}

export const IPC_CHANNELS = {
  GET_CHATS: 'db:get-chats',
  GET_MESSAGES: 'db:get-messages',
  SEARCH_MESSAGES: 'db:search-messages',
  ON_NEW_MESSAGE: 'sync:new-message',
  ON_CONNECTION_STATUS: 'sync:connection-status',
  SIMULATE_DROP: 'sync:simulate-drop',
  MARK_READ: 'db:mark-read'
} as const;
