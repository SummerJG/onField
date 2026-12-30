import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Clock3 } from 'lucide-react'
import logo from '../assets/logo.svg'
import school from '../assets/school.webp'
import { go } from '../lib/route'
import { useStore } from '../lib/store'

const messages = {
  none: '가입하지 않은 이메일입니다. 먼저 회원가입을 해주세요.',
  pending: '아직 승인 전입니다. 관리자가 승인하면 로그인할 수 있습니다.',
  blocked: '사용할 수 없는 계정입니다. 관리자에게 문의해 주세요.',
}

export default function Auth() {
  const { login, signup, notify } = useStore()
  const [mode, setMode] = useState<'login' | 'signup' | 'wait'>('login')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const enter = (address: string) => {
    const r = login(address)
    if (r === 'ok') go('dashboard')
    else setError(messages[r])
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (mode === 'login') return enter(email)
    if (!name.trim()) return setError('이름을 입력해 주세요.')
    const r = signup(name, email)
    if (r === 'exists') setError('이미 가입 신청한 이메일입니다. 로그인해 주세요.')
    else if (r === 'approved') { setMode('login'); notify('미리 승인된 이메일입니다. 바로 로그인하세요.') }
    else setMode('wait')
  }
  const swap = (m: typeof mode) => { setMode(m); setError('') }

  return (
    <div className="grid min-h-dvh md:grid-cols-[1.1fr_1fr]">
      <section className="relative flex flex-col items-center justify-center overflow-hidden bg-white px-6 pt-8 pb-28 text-center md:pt-10 md:pb-[26%]">
        <motion.img src={logo} alt="ON FIELD 온필드" className="w-full max-w-[300px] md:max-w-[500px]" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
        <motion.h1 className="mt-6 text-[clamp(23px,2.900vw,38px)] leading-[1.35] font-bold tracking-tight md:mt-10" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>시선은 하나님에게로,<br />도전은 세계로!</motion.h1>
        <img src={school} alt="" className="absolute bottom-0 left-1/2 w-[118%] max-w-none -translate-x-1/2" />
      </section>
      <section className="grid place-items-center px-6 py-10">
        <div className="w-full max-w-[400px]">
          <AnimatePresence mode="wait">
            {mode === 'wait' ? (
              <motion.div key="wait" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <span className="grid size-14 place-items-center rounded-2xl bg-peony-soft text-rose"><Clock3 /></span>
                <h2 className="mt-5 text-[28px] font-bold tracking-tight">승인을 기다리고 있습니다</h2>
                <p className="mt-2 text-ink-2"><b className="text-ink">{email}</b> 주소로 가입 신청했습니다. 관리자가 승인하면 이 이메일로 로그인할 수 있습니다.</p>
                <button type="button" className="btn-line mt-6 w-full" onClick={() => swap('login')}>로그인 화면으로</button>
              </motion.div>
            ) : (
              <motion.form key={mode} onSubmit={submit} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <h2 className="text-[28px] font-bold tracking-tight">{mode === 'login' ? '로그인' : '회원가입'}</h2>
                <p className="mt-1 text-ink-2">{mode === 'login' ? '승인받은 이메일로만 들어올 수 있습니다.' : '가입 후 관리자의 승인을 받아야 합니다.'}</p>
                {mode === 'signup' && <label className="mt-6 block font-semibold">이름<input id="signup-name" className="field mt-1.5 font-normal" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required /></label>}
                <label className="mt-5 block font-semibold">이메일<input id="auth-email" type="email" className="field mt-1.5 font-normal" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} autoComplete="email" placeholder="name@school.kr" required /></label>
                {error && <p role="alert" className="mt-3 rounded-xl bg-peony-soft px-3.5 py-2.5 text-rose">{error}</p>}
                <button className="btn-ink mt-5 w-full">{mode === 'login' ? '로그인' : '가입 신청'}</button>
                <p className="mt-4 text-center text-ink-2">{mode === 'login' ? '처음이신가요? ' : '이미 가입하셨나요? '}<button type="button" className="min-h-11 px-1 font-semibold text-ink underline underline-offset-4" onClick={() => swap(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? '회원가입' : '로그인'}</button></p>
              </motion.form>
            )}
          </AnimatePresence>
          <div className="mt-8 border-t border-line pt-6">
            <p className="font-semibold">체험용 계정으로 둘러보기</p>
            <div className="mt-3 grid gap-2">
              {[['admin@onfield.example', '관리자', '학생 등록, 전체 현황, 회원 승인'], ['teacher@onfield.example', '교사', '담당 학생과 순회지도 기록']].map(([mail, role, what]) => (
                <button key={mail} type="button" onClick={() => enter(mail)} className="group flex min-h-14 items-center gap-3 rounded-xl border border-line bg-white px-4 text-left transition-colors hover:border-dusk hover:bg-dusk-soft">
                  <span className="flex-1"><b>{role}</b><span className="ml-2 text-ink-2">{what}</span></span><ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </button>
              ))}
            </div>
            <p className="mt-4 text-[13px] text-ink-2">처음에는 학생이 비어 있습니다. 관리자로 들어가 예시 파일을 불러와 보세요. 가입 정보는 이 브라우저에만 저장되며, 이메일 소유 여부는 확인하지 않습니다.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
