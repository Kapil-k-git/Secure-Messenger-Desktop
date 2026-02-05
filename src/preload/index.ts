import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { IPC_CHANNELS } from '../shared/types'

// Custom APIs for renderer
const api = {
  getChats: (limit: number, offset: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_CHATS, { limit, offset }),
  getMessages: (chatId: string, limit: number, beforeTs?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_MESSAGES, { chatId, limit, beforeTs }),
  searchMessages: (chatId: string, query: string, limit: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.SEARCH_MESSAGES, { chatId, query, limit }),
  markRead: (chatId: string) => ipcRenderer.send(IPC_CHANNELS.MARK_READ, chatId),
  simulateConnectionDrop: () => ipcRenderer.send(IPC_CHANNELS.SIMULATE_DROP),
  forceReconnect: () => ipcRenderer.send('sync:reconnect'),

  onNewMessage: (callback: (msg: any) => void) => {
    const subscription = (_: any, msg: any) => callback(msg)
    ipcRenderer.on(IPC_CHANNELS.ON_NEW_MESSAGE, subscription)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.ON_NEW_MESSAGE, subscription)
  },

  onConnectionStatus: (callback: (status: string) => void) => {
    const subscription = (_: any, status: string) => callback(status)
    ipcRenderer.on(IPC_CHANNELS.ON_CONNECTION_STATUS, subscription)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.ON_CONNECTION_STATUS, subscription)
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
