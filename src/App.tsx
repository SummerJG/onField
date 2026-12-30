import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { Building2, FileText, House, LogOut, FileSpreadsheet, MapPin, RefreshCw, UserCheck, UsersRound, type LucideIcon } from 'lucide-react'
import logo from './assets/logo.svg'
import { LightboxProvider } from './components/Lightbox'
import { IconTile, Sheet, type Tone } from './components/ui'
import { TODAY, YEAR, canSeeStudent, findStudent, fmt, students } from './lib/derive'
import { go, useRoute } from './lib/route'
import { useStore } from './lib/store'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Import from './pages/Import'
import Members from './pages/Members'
import StudentDetail from './pages/StudentDetail'
import Students from './pages/Students'
import Visits from './pages/Visits'

const nav: { id: string; label: string; icon: LucideIcon; tone: Tone }[] = [
  { id: 'dashboard', label: '대시보드', icon: House, tone: 'blue' },
  { id: 'students', label: '학생', icon: UsersRound, tone: 'blue' },
  { id: 'visits', label: '순회지도', icon: MapPin, tone: 'rose' },
]
const later: { label: string; icon: LucideIcon; tone: Tone }[] = [
  { label: '기업', icon: Building2, tone: 'blue' },
  { label: '복교', icon: RefreshCw, tone: 'olive' },
  { label: '협약서', icon: FileText, tone: 'lemon' },
]

export default function App() {
  const { me, members, logout, ready, toast } = useStore()
  const route = useRoute()
  const [path, query] = route.split('--')
  const inDetail = path.startsWith('student-')
  const found = inDetail ? findStudent(path.slice(8)) : undefined
  const detail = me && found && canSeeStudent(me, found.id) ? found : undefined
  const page = inDetail ? (query || 'students') : path
  const items = me?.role === '관리자' ? [...nav, { id: 'import', label: '학생 등록', icon: FileSpreadsheet, tone: 'olive' as const }, { id: 'members', label: '회원 관리', icon: UserCheck, tone: 'lemon' as const }] : nav
  const current = items.some((n) => n.id === page) ? page : 'dashboard'
  const pending = members.filter((m) => m.status === '승인 대기').length

  useEffect(() => { scrollTo(0, 0) }, [current, me?.id])

  return (
    <LightboxProvider>
      {!me ? <Auth /> : (
        <div className="lg:flex">
          <aside className="z-30 flex items-center gap-1 max-sm:flex-wrap border-b border-line bg-white px-4 py-2 max-lg:sticky max-lg:top-0 lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:items-stretch lg:border-r lg:border-b-0 lg:px-4 lg:py-6">
            <a href="#dashboard" className="mr-1 shrink-0 max-sm:mr-auto lg:mr-0 lg:mb-6"><img src={logo} alt="ON FIELD 온필드 홈" className="h-12 w-auto lg:h-auto lg:w-full" /></a>
            <nav className="flex flex-1 gap-1 max-sm:order-last max-sm:basis-full max-sm:justify-between md:overflow-x-auto lg:flex-none lg:flex-col" aria-label="주 메뉴">
              {items.map(({ id, label, icon, tone }) => (
                <a key={id} href={`#${id}`} aria-current={current === id ? 'page' : undefined} aria-label={label} className={`relative flex min-h-11 shrink-0 items-center gap-3 rounded-2xl p-1.5 font-semibold max-sm:flex-1 max-sm:flex-col max-sm:gap-0.5 max-sm:py-1 lg:pr-3 transition-colors ${current === id ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}>
                  {current === id && <motion.span layoutId="nav" className="absolute inset-0 rounded-2xl bg-dusk-soft" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                  <span className="relative"><IconTile icon={icon} tone={tone} size={36} /></span><span className="relative max-sm:text-[13px] sm:max-md:hidden">{label}</span>
                  {id === 'members' && pending > 0 && <span className="num relative ml-auto max-sm:absolute max-sm:-top-0.5 max-sm:left-[calc(50%+8px)] grid min-w-6 place-items-center rounded-full bg-rose px-1.5 text-[13px] font-bold text-white">{pending}</span>}
                </a>
              ))}
            </nav>
            <div className="mt-6 hidden border-t border-line pt-5 lg:block">
              <p className="px-3 pb-1 text-[13px] text-ink-2">디자인 확정 후 제작</p>
              {later.map(({ label, icon, tone }) => <p key={label} className="flex items-center gap-3 p-1.5 text-ink-2"><span className="opacity-60"><IconTile icon={icon} tone={tone} size={36} /></span>{label}</p>)}
            </div>
            <div className="flex items-center gap-1 lg:mt-auto lg:border-t lg:border-line lg:pt-4">
              <div className="hidden flex-1 px-3 lg:block"><p className="font-semibold">{me.name}</p><p className="text-[13px] text-ink-2">{me.role}</p></div>
              <button type="button" onClick={logout} title="로그아웃" aria-label="로그아웃" className="grid size-11 place-items-center rounded-xl text-ink-2 hover:bg-well hover:text-ink"><LogOut size={18} /></button>
            </div>
          </aside>
          <main className="min-w-0 flex-1">
            <p className="num border-b border-line bg-white px-5 py-2.5 text-[13px] text-ink-2 md:px-9">{students.length ? `${YEAR}학년도 · ${me.role === '교사' ? `담당 학생 ${students.filter((x) => canSeeStudent(me, x.id)).length}` : `학생 ${students.length}`}명 · 기준일 ${fmt(TODAY)}` : '시연판'}</p>
            <motion.div key={current} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
              {!ready ? <p role="status" className="px-5 py-24 text-center text-ink-2">학생 자료를 불러오는 중입니다</p> : <>
              {current === 'dashboard' && <Dashboard />}
              {current === 'students' && <Students />}
              {current === 'visits' && <Visits />}
              {current === 'import' && <Import />}
              {current === 'members' && <Members />}
              </>}
            </motion.div>
          </main>
          <Sheet side open={!!detail} onClose={() => go(current)} label={detail ? `${detail.name} 학생 상세` : '학생 상세'}>
            {detail && <StudentDetail key={detail.id} student={detail} />}
          </Sheet>
        </div>
      )}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        <AnimatePresence>
          {toast && <motion.p key={toast} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="flex items-center gap-2 rounded-xl bg-ink px-4 py-3 font-semibold text-white"><Done />{toast}</motion.p>}
        </AnimatePresence>
      </div>
    </LightboxProvider>
  )
}

const Done = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><motion.circle cx="11" cy="11" r="11" fill="#3957a3" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }} /><motion.path d="m6.500 11.500 3 3 6-6.500" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.12, duration: 0.3 }} /></svg>
)
