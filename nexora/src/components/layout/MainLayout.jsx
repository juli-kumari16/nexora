import { Outlet } from 'react-router-dom'
import AnnouncementBar from './AnnouncementBar'
import Header from './Header'
import Footer from './Footer'
import CompareBar from '../common/CompareBar'
import LiveChatWidget from '../chat/LiveChatWidget'

export default function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101828]">
      <AnnouncementBar />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CompareBar />
      <LiveChatWidget />
    </div>
  )
}
