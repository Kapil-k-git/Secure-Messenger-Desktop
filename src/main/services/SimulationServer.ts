import { WebSocketServer, WebSocket } from 'ws'
import { randomUUID } from 'crypto'

export class SimulationServer {
  private wss: WebSocketServer | null = null
  private interval: NodeJS.Timeout | null = null
  private port = 8080

  start() {
    this.wss = new WebSocketServer({ port: this.port })
    console.log(`Simulation Server running on port ${this.port}`)

    this.wss.on('connection', (ws) => {
      console.log('Client connected to Simulation Server')
      ws.on('close', () => {
        console.log('Client disconnected from Simulation Server')
      })
    })

    this.startEmitting()
  }

  private startEmitting() {
    // Emit a message every 1-3 seconds
    const emit = () => {
      if (!this.wss) return
      const delay = Math.floor(Math.random() * 2000) + 1000
      this.interval = setTimeout(() => {
        this.broadcastMessage()
        emit()
      }, delay)
    }
    emit()
  }

  private broadcastMessage() {
    if (!this.wss) return
    // We assume the DB has chats "User 1"..."User 200".
    // We'll pick a random Chat ID from the known logic or just random.
    // Since we don't have access to DB here easily (unless we import),
    // we'll rely on the fact that SyncService will handle "unknown chat" or we
    // hardcode/query logic.
    // Actually, to make it work, let's assume valid Chat IDs are generated or known.
    // In `seed.ts`, IDs are randomUUIDs.
    // The server doesn't know the IDs unless we feed them or it generates new chats.
    // Requirement B: "Emit a new message for a random chat".
    // If we emit for a random UUID, it won't match existing chats unless we CREATE it.
    // Or we should allow the server to read the DB? No, separation.
    // Easy fix: The Client sends the list of Chat IDs to the Server on connect?
    // Or simpler: The Server generates messages with the *intent* that the Client maps them.
    // But the Client needs valid `chatId` to write to `messages` table which has FK.
    // SOLUTION: The Server will emit an event with a "User Index" (1-200) and the Client maps it to the real ID (DB lookup).
    // OR: The Client sends `subscribe` with chatIDs.
    // Let's go with: Client sends "Hello, here are my ChatIDs" (just a few for simulation).
    // Or just fetch all ChatIDs in SyncService and picking a random one? No, Server emits.
    // Let's have the Server generate a `chatIndex` (0-199). The Client queries DB for all chats, picks the Nth one.
    // Actually, `chatId` in the event payload: "{ chatId, ... }".
    // If I want to correctly update the DB, the `chatId` must exist.
    // I will simply make the SimulationServer *also* access the DB or just be dumb and the Client fixes it.
    // Let's make the Client robust: If `chatId` is unknown, maybe ignore or create?
    // Let's make the Server dumb: It emits `chatIndex`. Client maps `chatIndex` -> `chatId`.
    // Payload: { chatIndex: number, body: string, sender: string, ts: number, id: string }
    const payload = JSON.stringify({
      type: 'new-message',
      data: {
        id: randomUUID(),
        chatIndex: Math.floor(Math.random() * 200), // 0-199
        ts: Date.now(),
        sender: 'them',
        body: `Real-time message ${randomUUID().substring(0, 4)}`
      }
    })

    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload)
      }
    })
  }

  stop() {
    if (this.interval) clearTimeout(this.interval)
    this.wss?.close()
  }
}
