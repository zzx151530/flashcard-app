import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useStore } from './state/store'
import Toast from './components/Toast'
import { BookOpen } from './components/Icons'
import Home from './screens/Home'
import Review from './screens/Review'
import Quiz from './screens/Quiz'
import WrongAnswers from './screens/WrongAnswers'
import WrongDetail from './screens/WrongDetail'
import WrongReview from './screens/WrongReview'
import Stats from './screens/Stats'
import Search from './screens/Search'
import CustomStudy from './screens/CustomStudy'
import Inbox from './screens/Inbox'

function Splash() {
  return (
    <div className="flex h-[100dvh] w-full max-w-[440px] flex-col items-center justify-center gap-4 bg-bg">
      <div className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-primary-solid shadow-cta">
        <BookOpen size={28} className="text-white" strokeWidth={2.1} />
      </div>
      <span className="text-[13px] font-medium text-text3">Echo · 加载中…</span>
    </div>
  )
}

export default function App() {
  const ready = useStore((s) => s.ready)
  const bootstrap = useStore((s) => s.bootstrap)

  useEffect(() => {
    void bootstrap()
  }, [bootstrap])

  if (!ready) return <Splash />

  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/review" element={<Review />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/wrong" element={<WrongAnswers />} />
        <Route path="/wrong-review" element={<WrongReview />} />
        <Route path="/wrong/:id" element={<WrongDetail />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/search" element={<Search />} />
        <Route path="/custom" element={<CustomStudy />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toast />
    </>
  )
}
