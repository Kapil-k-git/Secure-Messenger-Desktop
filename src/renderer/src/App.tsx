import { Sidebar } from './components/Sidebar'
import { ChatWindow } from './components/ChatWindow'

function App() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-100">
      <Sidebar />
      <ChatWindow />
    </div>
  )
}

export default App
