import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { initDB, getDB } from './db/index'
import { getChats, getMessages, searchMessages, markChatRead } from './db/queries'
import { SimulationServer } from './services/SimulationServer'
import { SyncService } from './services/SyncService'
import { IPC_CHANNELS } from '../shared/types'

let syncService: SyncService | null = null
const simServer = new SimulationServer()

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false, // We need to ensure preload has access
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // Start Sync Service once window is ready to receive events
  if (!syncService) {
    syncService = new SyncService(mainWindow)
  }

  // HMR for renderer base on electron-vite cli.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.secure-messenger')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Initialize DB
  initDB()

  // Start Simulation Server
  simServer.start()

  // IPC Handlers
  ipcMain.handle(IPC_CHANNELS.GET_CHATS, (_, { limit, offset }) => {
    return getChats(getDB(), limit, offset)
  })

  ipcMain.handle(IPC_CHANNELS.GET_MESSAGES, (_, { chatId, limit, beforeTs }) => {
    return getMessages(getDB(), chatId, limit, beforeTs)
  })

  ipcMain.handle(IPC_CHANNELS.SEARCH_MESSAGES, (_, { chatId, query, limit }) => {
    return searchMessages(getDB(), chatId, query, limit)
  })

  ipcMain.on(IPC_CHANNELS.MARK_READ, (_, chatId) => {
    markChatRead(getDB(), chatId)
  })

  ipcMain.on(IPC_CHANNELS.SIMULATE_DROP, () => {
    syncService?.simulateDrop()
  })

  // Add a handler to reconnect if needed
  ipcMain.on('sync:reconnect', () => {
    // Add this channel to types if not present, or use existing one
    syncService?.forceReconnect()
  })

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  simServer.stop()
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
