import React, { useEffect, useState } from 'react'
import { Virtuoso } from 'react-virtuoso'
import { useDispatch, useSelector } from 'react-redux'
import { RootState, AppDispatch } from '../store'
import { fetchChats, handleNewMessage, markReadInState } from '../store/chatsSlice'
import { setActiveChat, fetchMessages } from '../store/messagesSlice'
import { Wifi, WifiOff, RefreshCw } from 'lucide-react'
import clsx from 'clsx'

export const Sidebar: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { items: chats, status, offset } = useSelector((state: RootState) => state.chats)
  const activeChatId = useSelector((state: RootState) => state.messages.activeChatId)
  const [connectionStatus, setConnectionStatus] = useState('connected')

  useEffect(() => {
    // Initial fetch
    dispatch(fetchChats(0))

    const unsubMsg = window.api.onNewMessage((msg) => {
      dispatch(handleNewMessage(msg))
    })

    const unsubStatus = window.api.onConnectionStatus((s) => setConnectionStatus(s))

    return () => {
      unsubMsg()
      unsubStatus()
    }
  }, [dispatch])

  const toggleConnection = () => {
    if (connectionStatus === 'offline') {
      window.api.forceReconnect()
    } else {
      window.api.simulateConnectionDrop()
    }
  }

  const loadMore = () => {
    if (status !== 'loading') {
      dispatch(fetchChats(offset))
    }
  }

  return (
    <div className="flex flex-col h-full border-r border-gray-300 bg-white w-80">
      {/* Header */}
      <div className="p-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
        <h1 className="font-bold text-lg text-gray-700">Chats</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleConnection}
            className="p-1 rounded hover:bg-gray-200"
            title={connectionStatus === 'offline' ? 'Reconnect' : 'Simulate Drop'}
          >
            {connectionStatus === 'connected' && <Wifi size={18} className="text-green-600" />}
            {connectionStatus === 'reconnecting' && (
              <RefreshCw size={18} className="text-orange-500 animate-spin" />
            )}
            {connectionStatus === 'offline' && <WifiOff size={18} className="text-gray-400" />}
          </button>
        </div>
      </div>

      {/* List */}
      <div className="flex-1">
        <Virtuoso
          style={{ height: '100%' }}
          data={chats}
          endReached={loadMore}
          itemContent={(_, chat) => {
            return (
              <div
                className={clsx(
                  'p-3 border-b border-gray-200 hover:bg-gray-100 cursor-pointer flex justify-between items-center',
                  activeChatId === chat.id && 'bg-blue-50'
                )}
                onClick={() => {
                  dispatch(setActiveChat(chat.id))
                  dispatch(fetchMessages({ chatId: chat.id }))
                  dispatch(markReadInState(chat.id))
                  window.api.markRead(chat.id)
                }}
              >
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-800 truncate">{chat.title}</h3>
                  <p className="text-xs text-gray-500">
                    {new Date(chat.lastMessageAt).toLocaleTimeString()}
                  </p>
                </div>
                {chat.unreadCount > 0 && (
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                    {chat.unreadCount}
                  </span>
                )}
              </div>
            )
          }}
        />
      </div>
    </div>
  )
}
