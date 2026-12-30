import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { Building2, CircleCheck, FileSignature, LayoutDashboard, LogOut, MapPin, RotateCcw, Undo2, UserCheck, Users } from 'lucide-react'
import { Sheet } from './components/ui'
import { TODAY, YEAR } from './data/demo'
import { fmt, studentOf } from './lib/derive'
import { go, useRoute } from './lib/route'
import { useStore } from './lib/store'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Members from './pages/Members'
import StudentDetail from './pages/StudentDetail'
import Students from './pages/Students'
import Visits from './pages/Visits'

const nav = [
  { id: 'dashboard', label: '대시보드', icon: LayoutDashboard },
  { id: 'students', label: '학생', icon: Users },
  { id: 'visits', label: '순회지도', icon: MapPin },
]
const later = [
  { label: '기업', icon: Building2 },
  { label: '복교', icon: Undo2 },
  { label: '협약서', icon: FileSignature },
]

export default function App() {
  const { me, members, logout, reset, toast } = useStore()
  const route = useRoute()
  const [path, query] = route.split('--')
  const inDetail = path.startsWith('student-')
  const detail = inDetail ? studentOf(path.slice(8)) : undefined
  const page = inDetail ? (query || 'students') : path
  const items = me?.role === '관리자' ? [...nav, { id: 'members', label: '회원 승인', icon: UserCheck }] : nav
  const current = items.some((n) => n.id === page) ? page : 'dashboard'
  const pending = members.filter((m) => m.status === '승인 대기').length

  useEffect(() => { scrollTo(0, 0) }, [current, me?.id])

  return (
    <>
      {!me ? <Auth /> : (
        <div className="lg:flex">
          <aside className="z-30 flex items-center gap-1 border-b border-line bg-white px-4 py-2 max-lg:sticky max-lg:top-0 lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:items-stretch lg:border-r lg:border-b-0 lg:px-4 lg:py-6">
            <a href="#dashboard" className="mr-2 flex min-h-11 items-center gap-2 px-2 text-xl font-extrabold tracking-tight lg:mb-6"><Mark />onField</a>
            <nav className="flex flex-1 gap-1 overflow-x-auto lg:flex-none lg:flex-col" aria-label="주 메뉴">
              {items.map(({ id, label, icon: Icon }) => (
                <a key={id} href={`#${id}`} aria-current={current === id ? 'page' : undefined} aria-label={label} className={`relative flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 font-semibold transition-colors ${current === id ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}>
                  {current === id && <motion.span layoutId="nav" className="absolute inset-0 rounded-xl bg-sky-soft" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                  <Icon size={19} className="relative" /><span className="relative max-sm:hidden">{label}</span>
                  {id === 'members' && pending > 0 && <span className="num relative ml-auto grid min-w-6 place-items-center rounded-full bg-flag px-1.5 text-[13px] font-bold text-ink">{pending}</span>}
                </a>
              ))}
            </nav>
            <div className="mt-6 hidden border-t border-line pt-5 lg:block">
              <p className="px-3 pb-1 text-[13px] text-ink-2">디자인 확정 후 제작</p>
              {later.map(({ label, icon: Icon }) => <p key={label} className="flex min-h-10 items-center gap-3 px-3 text-ink-2/70"><Icon size={19} />{label}</p>)}
            </div>
            <div className="flex items-center gap-1 lg:mt-auto lg:border-t lg:border-line lg:pt-4">
              <div className="hidden flex-1 px-3 lg:block"><p className="font-semibold">{me.name}</p><p className="text-[13px] text-ink-2">{me.role}</p></div>
              <button type="button" onClick={reset} title="시연 데이터 초기화" aria-label="시연 데이터 초기화" className="grid size-11 place-items-center rounded-xl text-ink-2 hover:bg-well hover:text-ink"><RotateCcw size={18} /></button>
              <button type="button" onClick={logout} title="로그아웃" aria-label="로그아웃" className="grid size-11 place-items-center rounded-xl text-ink-2 hover:bg-well hover:text-ink"><LogOut size={18} /></button>
            </div>
          </aside>
          <main className="min-w-0 flex-1">
            <p className="num border-b border-line px-5 py-2.5 text-[13px] text-ink-2 md:px-9">{YEAR}학년도 · 시연 기준일 {fmt(TODAY)} · 학생, 교사, 기업은 모두 가상입니다</p>
            <motion.div key={current} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
              {current === 'dashboard' && <Dashboard />}
              {current === 'students' && <Students />}
              {current === 'visits' && <Visits />}
              {current === 'members' && <Members />}
            </motion.div>
          </main>
          <Sheet side open={!!detail} onClose={() => go(current)} label={detail ? `${detail.name} 학생 상세` : '학생 상세'}>
            {detail && <StudentDetail key={detail.id} student={detail} />}
          </Sheet>
        </div>
      )}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        <AnimatePresence>
          {toast && <motion.p key={toast} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="flex items-center gap-2 rounded-xl bg-ink px-4 py-3 font-semibold text-white"><CircleCheck size={18} className="text-sky" />{toast}</motion.p>}
        </AnimatePresence>
      </div>
    </>
  )
}

export const Mark = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="7" fill="#4fb3e8" /><path d="M0 19c6-5 11-1 16-4s7-4 10-4v8a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7Z" fill="#10223a" /><circle cx="17.500" cy="7.500" r="3.200" fill="#ff7a1a" /></svg>
)
