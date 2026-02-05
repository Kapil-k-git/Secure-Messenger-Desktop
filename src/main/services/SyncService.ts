import { WebSocket } from 'ws'
import { BrowserWindow } from 'electron'
import { getDB } from '../db/index'
import { saveMessage } from '../db/queries'
import { IPC_CHANNELS, ConnectionStatus } from '../../shared/types'
import { securityService } from './SecurityService'

export class SyncService {
  private ws: WebSocket | null = null
  private url = 'ws://localhost:8080'
  private mainWindow: BrowserWindow
  private retryDelay = 1000
  private maxDelay = 30000
  private isIntentionalDrop = false
  private chatIds: string[] = []

  // Heartbeat config
  private pingInterval: NodeJS.Timeout | null = null
  private pongTimeout: NodeJS.Timeout | null = null
  private readonly PING_DELAY = 10000 // 10s
  private readonly PONG_TIMEOUT = 5000 // 5s

  constructor(window: BrowserWindow) {
    this.mainWindow = window
    this.loadChatIds()
    this.connect()
  }

  private loadChatIds() {
    try {
      const db = getDB()
      const chats = db.prepare('SELECT id FROM chats').all() as { id: string }[]
      this.chatIds = chats.map((c) => c.id)
    } catch (e) {
      console.error('Failed to load chat IDs')
    }
  }

  public connect() {
    if (this.isIntentionalDrop) return
    if (this.chatIds.length === 0) this.loadChatIds()

    this.updateStatus('reconnecting')
    console.log(`Connecting to ${this.url}...`)

    this.ws = new WebSocket(this.url)

    this.ws.on('open', () => {
      console.log('SyncService: Connected')
      this.updateStatus('connected')
      this.retryDelay = 1000 // Reset backoff
      this.isIntentionalDrop = false
      this.startHeartbeat()
    })

    this.ws.on('message', (data) => {
      try {
        const parsed = JSON.parse(data.toString())
        if (parsed.type === 'new-message') {
          this.handleNewMessage(parsed.data)
        }
      } catch (e) {
        console.error('Failed to parse message')
      }
    })

    this.ws.on('pong', () => {
      this.handlePong()
    })

    this.ws.on('close', () => {
      console.log('SyncService: Disconnected')
      this.stopHeartbeat()
      this.updateStatus('offline')
      
      if (!this.isIntentionalDrop) {
        this.scheduleReconnect()
      }
    })

    this.ws.on('error', (err) => {
      console.error('WS Error:', err.message)
      this.ws?.terminate() // Ensure close triggers
    })
  }

  private startHeartbeat() {
    this.stopHeartbeat()
    this.pingInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        console.log('Sending PING')
        this.ws.ping()
        // Set strict timeout waiting for PONG
        this.pongTimeout = setTimeout(() => {
          console.warn('PONG timeout! Terminating connection.')
          this.ws?.terminate()
        }, this.PONG_TIMEOUT)
      }
    }, this.PING_DELAY)
  }

  private handlePong() {
    console.log('Received PONG')
    if (this.pongTimeout) {
      clearTimeout(this.pongTimeout)
      this.pongTimeout = null
    }
  }

  private stopHeartbeat() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval)
      this.pingInterval = null
    }
    if (this.pongTimeout) {
      clearTimeout(this.pongTimeout)
      this.pongTimeout = null
    }
  }

  private scheduleReconnect() {
    console.log(`Reconnecting in ${this.retryDelay}ms...`)
    setTimeout(() => {
      this.connect()
      this.retryDelay = Math.min(this.retryDelay * 2, this.maxDelay)
    }, this.retryDelay)
  }

  private handleNewMessage(data: any) {
    let chatId = this.chatIds[data.chatIndex]
    if (!chatId && this.chatIds.length > 0) {
      chatId = this.chatIds[0]
    }
    if (chatId) {
      // Decrypt the body
      const decryptedBody = securityService.decrypt(data.body)
      
      const msg = {
        id: data.id,
        chatId,
        ts: data.ts,
        sender: data.sender,
        body: decryptedBody
      }

      try {
        saveMessage(getDB(), msg)
        // Notify Renderer (send decrypted)
        this.mainWindow.webContents.send(IPC_CHANNELS.ON_NEW_MESSAGE, msg)
        // console.log(`Saved new message for chat ${chatId.substring(0, 8)} (content hidden)`)
      } catch (e) {
        console.error('Failed to save message')
      }
    }
  }

  private updateStatus(status: ConnectionStatus) {
    if (!this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(IPC_CHANNELS.ON_CONNECTION_STATUS, status)
    }
  }

  public simulateDrop() {
    console.log('Simulating connection drop...')
    this.isIntentionalDrop = true
    this.stopHeartbeat()
    this.ws?.terminate()
    this.updateStatus('offline')
  }

  public forceReconnect() {
    console.log('Forcing reconnect...')
    this.isIntentionalDrop = false
    this.connect()
  }
}
