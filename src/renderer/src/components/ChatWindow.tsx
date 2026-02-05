import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { RootState, AppDispatch } from '../store'
import { fetchMessages, searchInChat, receiveMessage } from '../store/messagesSlice'
import { markReadInState } from '../store/chatsSlice'
import { Search, ChevronUp, X, ChevronDown } from 'lucide-react'
import { Virtuoso, VirtuosoHandle } from 'react-virtuoso'
import clsx from 'clsx'


export const ChatWindow: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const {
    activeChatId,
    items: messages,
    status,
    hasMore
  } = useSelector((state: RootState) => state.messages)
  const virtuosoRef = useRef<VirtuosoHandle>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [atBottom, setAtBottom] = useState(true)

  // Bidirectional scrolling support
  const INITIAL_ITEM_COUNT = 10000
  const [firstItemIndex, setFirstItemIndex] = useState(INITIAL_ITEM_COUNT)
  const prevMessagesRef = useRef(messages)

  useEffect(() => {
    const currentMsgs = messages
    const prevMsgs = prevMessagesRef.current
    if (currentMsgs.length > prevMsgs.length && prevMsgs.length > 0) {
      if (currentMsgs[0].id !== prevMsgs[0].id) {
        const diff = currentMsgs.length - prevMsgs.length
        setFirstItemIndex(idx => idx - diff)
      }
    } else if (currentMsgs.length === 0) {
      setFirstItemIndex(INITIAL_ITEM_COUNT)
    }
    prevMessagesRef.current = currentMsgs
  }, [messages])

  // Reset search when chat changes
  useEffect(() => {
    setSearchQuery('')
  }, [activeChatId])

  useEffect(() => {
    const unsub = window.api.onNewMessage((msg) => {
      dispatch(receiveMessage(msg))
      if (activeChatId === msg.chatId) {
        window.api.markRead(activeChatId)
        dispatch(markReadInState(activeChatId))
      }
    })
    return unsub
  }, [dispatch, activeChatId])

  const handleLoadOlder = () => {
    if (activeChatId && messages.length > 0 && hasMore && status !== 'loading') {
      const oldest = messages[0]
      dispatch(fetchMessages({ chatId: activeChatId, beforeTs: oldest.ts }))
    }
  }

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      if (activeChatId) {
        if (searchQuery.trim()) {
          dispatch(searchInChat({ chatId: activeChatId, query: searchQuery }))
        } else if (searchQuery === '') {
          // Only fetch if we were previously searching? 
          // Actually if query becomes empty, we should revert to normal view.
          // But `searchInChat` might overwrite items. 
          // We need to restore original view if empty.
          // The previous handleClearSearch logic did: dispatch(fetchMessages({ chatId: activeChatId }))
          // We can do that here.
          dispatch(fetchMessages({ chatId: activeChatId }))
        }
      }
    }, 500) // 500ms debounce

    return () => {
      clearTimeout(handler)
    }
  }, [searchQuery, activeChatId, dispatch])

  const handleClearSearch = () => {
    setSearchQuery('')
    // useEffect will handle the fetchMessages
  }

  const scrollToBottom = () => {
    virtuosoRef.current?.scrollToIndex({
      index: firstItemIndex + messages.length - 1,
      behavior: 'smooth'
    })
  }

  if (!activeChatId) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400 bg-gray-50">
        Select a chat to start messaging
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50">
      {/* Header */}
      <div className="p-4 bg-white border-b border-gray-200 flex justify-between items-center shadow-sm">
        <h2 className="font-bold text-gray-800">Chat {activeChatId.substring(0, 8)}...</h2>
        <div className="relative flex items-center w-64">
          <div className="absolute left-2 text-gray-400">
            <Search size={16} />
          </div>
          <input
            type="text"
            placeholder="Search..."
            className="w-full pl-9 pr-8 py-1.5 border rounded-full text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-100 transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-2 text-gray-400 hover:text-gray-600 focus:outline-none"
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-hidden relative">
        <Virtuoso
          ref={virtuosoRef}
          style={{ height: '100%' }}
          data={messages}
          firstItemIndex={firstItemIndex}
          initialTopMostItemIndex={firstItemIndex + messages.length - 1}
          followOutput="auto"
          atBottomStateChange={(isAtBottom) => setAtBottom(isAtBottom)}
          startReached={handleLoadOlder}
          components={{
            Header: () => (
              <div className="py-2 flex justify-center">
                {status === 'loading' ? (
                  <span className="text-xs text-gray-400">Loading history...</span>
                ) : hasMore ? (
                  <button
                    onClick={handleLoadOlder}
                    className="text-xs text-blue-500 hover:underline flex items-center gap-1"
                  >
                    <ChevronUp size={12} /> Load Older
                  </button>
                ) : (
                  <span className="text-xs text-gray-400">No more messages</span>
                )}
              </div>
            )
          }}
          itemContent={(_, msg) => (
            <div
              className={clsx(
                'flex flex-col mb-3',
                msg.sender === 'me' ? 'items-end' : 'items-start'
              )}
            >
              <div
                className={clsx(
                  'max-w-[70%] p-3 rounded-lg text-sm shadow-sm',
                  msg.sender === 'me'
                    ? 'bg-blue-500 text-white rounded-br-none'
                    : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
                )}
              >
                <p>{msg.body}</p>
                <span
                  className={clsx(
                    'text-xs block mt-1 text-right',
                    msg.sender === 'me' ? 'text-blue-100' : 'text-gray-400'
                  )}
                >
                  {new Date(msg.ts).toLocaleTimeString()}
                </span>
              </div>
            </div>
          )}
        />
        {!atBottom && (
          <button
            onClick={scrollToBottom}
            className="absolute bottom-4 right-4 bg-white p-2 rounded-full shadow-md text-blue-500 hover:bg-gray-50 border border-gray-200"
            title="Scroll to bottom"
          >
            <ChevronDown size={20} />
          </button>
        )}
      </div>

      {/* Input (Disabled/Placeholder) */}
      <div className="p-3 bg-white border-t border-gray-200">
        <div className="bg-gray-100 text-gray-400 p-3 rounded-lg text-sm italic">
          Sending disabled in simulation mode
        </div>
      </div>
    </div>
  )
}

