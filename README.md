# Secure Messenger Simulator

A connection-resilient, secure-messenger desktop application built with Electron, React, and TypeScript. This project simulates a secure messaging environment with local SQLite storage, virtualized lists for performance, and robust WebSocket synchronization.

## Features

-   **Local SQLite Storage**: Efficient data persistence using `better-sqlite3`.
-   **Real-time Sync**: WebSocket-based synchronization with heartbeat and exponential backoff.
-   **High Performance UI**: Virtualized message and chat lists using `react-virtuoso` to handle thousands of items seamlessly.
-   **Robust Connection**: Includes "Simulate Drop" functionality to test auto-recovery and offline states.
-   **Security Hygiene**: Architectural boundaries for encryption and strict logging policies to prevent data leaks.

## Setup Instructions

1.  **Install Dependencies**
    ```bash
    npm install
    ```
    *Note: If you encounter native module errors (better-sqlite3), run `npm rebuild`.*

2.  **Run Development Mode**
    ```bash
    npm run dev
    ```
    This will start the Electron app and the local WebSocket simulation server.

3.  **Run Tests**
    ```bash
    npx vitest run src/main/db/db.test.ts
    ```

## Architecture Overview

The application follows a standard Electron Main/Renderer architecture:

### 1. Main Process (`src/main`)
-   **Database**: `better-sqlite3` manages `chats.db`.
    -   *Schema*: Normalized `chats` and `messages` tables.
-   **SyncService**: Manages the WebSocket connection.
    -   Handles reconnection logic (exponential backoff).
    -   Maintains a heartbeat (PING/PONG) to detect zombie connections.
-   **SecurityService**: Acts as the boundary for encryption/decryption (currently a placeholder).

### 2. Renderer Process (`src/renderer`)
-   **React + specific UI**: Built with functional components and hooks.
-   **State Management**: Redux Toolkit manages global state (`chats`, `messages`).
-   **UI Performance**: `react-virtuoso` handles list virtualization, ensuring the DOM remains light even with 20,000+ messages.
-   **IPC**: Communicates with the Main process via `electron-preload`.

### Data Flow
1.  **Incoming Message**: WebSocket -> `SyncService` -> `SecurityService.decrypt` -> SQLite Write -> IPC Event -> Redux Store -> UI Update.
2.  **User Action (Load History)**: UI Scroll -> Redux Thunk -> IPC Invoke -> SQLite Query (Limit/Offset) -> Redux Store -> UI Prepend.

## Security Hygiene (Required)

Although this is a simulation, the following practices are enforced:
-   **Encryption Boundary**: All incoming/outgoing message bodies pass through `SecurityService` before hitting the DB or UI. In a real app, this would use `AES-GCM` or Signal Protocol.
-   **Log Hygiene**: Message content is **never** logged to the console. Debug logs use IDs or lengths only.
-   **IPC Security**: Context isolation is enabled. The renderer only has access to specific, safe API methods, not the entire Node.js environment.

## Trade-offs & Future Improvements

-   **Search**: Currently uses a basic SQL `LIKE` query. For production, I would use **FTS5 (SQLite Full-Text Search)** for high-performance full-text indexing and ranking.
-   **Sync Conflict Resolution**: The current sync accepts the server as truth. A real distributed system would improve this with **Vector Clocks** or **CRDTs** (Conflict-free Replicated Data Types) for multi-device consistency.
-   **Bundle Size**: Electron is heavy. For a lighter footprint, I would consider a PWA or Tauri backend.
-   **Testing**: E2E tests with Playwright would be added to cover the full UI flow.

## Database Indexes

To ensure performance with large datasets (20k+ messages), the following SQL indexes are implemented:
1.  `idx_chats_lastMessageAt`: Optimizes the chat list sort by date (`ORDER BY lastMessageAt DESC`).
2.  `idx_messages_chatId_ts`: Optimizes message retrieval for a specific chat (`WHERE chatId = ? ORDER BY ts DESC`).
