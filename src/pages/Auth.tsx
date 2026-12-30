import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Clock3 } from 'lucide-react'
import logo from '../assets/logo.svg'
import school from '../assets/school.webp'
import { demoLogin } from '../data/members'
import { go } from '../lib/route'
import { useStore } from '../lib/store'

const messages = {
  none: '가입하지 않은 이메일입니다.',
  password: '비밀번호가 맞지 않습니다.',
  pending: '아직 승인 전입니다. 관리자가 승인하면 로그인할 수 있습니다.',
  blocked: '사용할 수 없는 계정입니다. 관리자에게 문의해 주세요.',
}
type Role = '관리자' | '교사'

export default function Auth() {
  const { login, signup, notify } = useStore()
  const [mode, setMode] = useState<'login' | 'signup' | 'wait'>('login')
  const [role, setRole] = useState<Role>('관리자')
  const [email, setEmail] = useState<string>(demoLogin.관리자)
  const [password, setPassword] = useState<string>(demoLogin.password)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const toLogin = (r: Role, address: string = demoLogin[r], word: string = demoLogin.password) => { setMode('login'); setRole(r); setEmail(address); setPassword(word); setError('') }
  const toSignup = () => { setMode('signup'); setName(''); setEmail(''); setPassword(''); setError('') }
  const run = async () => {
    if (mode === 'login') {
      const r = await login(role, email, password)
      if (r === 'ok') go('dashboard')
      else setError(r === 'role' ? `${role} 계정이 아닙니다. ${role === '관리자' ? '교사' : '관리자'} 로그인을 이용해 주세요.` : messages[r])
      return
    }
    if (!name.trim()) return setError('이름을 입력해 주세요.')
    if (password.length < 4) return setError('비밀번호는 4자 이상으로 정해 주세요.')
    const r = await signup(name, email, password)
    if (r === 'exists') setError('이미 가입 신청한 이메일입니다. 로그인해 주세요.')
    else if (r === 'approved') { toLogin('교사', email, password); notify('미리 승인된 이메일입니다. 바로 로그인하세요.') }
    else setMode('wait')
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    try { await run() } catch { setError('처리하지 못했습니다. 다시 시도해 주세요.') }
    setBusy(false)
  }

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
                <button type="button" className="btn-line mt-6 w-full" onClick={() => toLogin('교사', email, '')}>로그인 화면으로</button>
              </motion.div>
            ) : (
              <motion.form key={mode} onSubmit={(e) => void submit(e)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                {mode === 'login' && (
                  <div className="mb-7 grid grid-cols-2 rounded-xl border border-line bg-white p-1" role="group" aria-label="로그인 구분">
                    {(['관리자', '교사'] as const).map((r) => <button key={r} type="button" aria-pressed={role === r} onClick={() => toLogin(r)} className="relative min-h-11 rounded-lg font-semibold">{role === r && <motion.span layoutId="role" className="absolute inset-0 rounded-lg bg-dusk" transition={{ type: 'spring', stiffness: 460, damping: 38 }} />}<span className={`relative ${role === r ? 'text-white' : 'text-ink-2'}`}>{r}</span></button>)}
                  </div>
                )}
                <h2 className="text-[28px] font-bold tracking-tight">{mode === 'login' ? `${role} 로그인` : '교사 회원가입'}</h2>
                <p className="mt-1 text-ink-2">{mode === 'login' ? '예시 계정이 입력되어 있습니다. 로그인을 누르면 바로 들어갑니다.' : '교사만 가입할 수 있으며, 관리자의 승인이 필요합니다. 학생은 가입할 수 없습니다.'}</p>
                {mode === 'signup' && <label className="mt-5 block font-semibold">이름<input id="signup-name" className="field mt-1.5 font-normal" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required /></label>}
                <label className="mt-5 block font-semibold">{mode === 'login' ? `${role} 이메일` : '이메일'}<input id="auth-email" type="email" className="field mt-1.5 font-normal" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} autoComplete="username" placeholder="name@school.kr" required /></label>
                <label className="mt-4 block font-semibold">{mode === 'login' ? `${role} 비밀번호` : '비밀번호'}<input id="auth-password" type="password" className="field mt-1.5 font-normal" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label>
                {mode === 'login' ? <p className="num mt-1.5 text-[14px] text-ink-2">예시 비밀번호 {demoLogin.password}</p>
                  : <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-2.5"><input id="signup-teacher" type="checkbox" required className="size-5 accent-dusk" />저는 이 학교의 교사입니다</label>}
                {error && <p role="alert" className="mt-3 rounded-xl bg-peony-soft px-3.5 py-2.5 text-rose">{error}</p>}
                <button className="btn-ink mt-5 w-full" disabled={busy}>{busy ? '확인하는 중' : mode === 'login' ? `${role} 로그인` : '가입 신청'}</button>
                {(mode === 'signup' || role === '교사') && <p className="mt-4 text-center text-ink-2">{mode === 'login' ? '처음이신가요? ' : '이미 가입하셨나요? '}<button type="button" className="min-h-11 px-1 font-semibold text-ink underline underline-offset-4" onClick={() => (mode === 'login' ? toSignup() : toLogin('교사'))}>{mode === 'login' ? '교사 회원가입' : '교사 로그인'}</button></p>}
              </motion.form>
            )}
          </AnimatePresence>
          <p className="mt-8 border-t border-line pt-5 text-[13px] text-ink-2">시연판입니다. 학생은 모두 가상이며, 가입 정보는 이 브라우저에만 저장됩니다. 평소 쓰는 비밀번호는 입력하지 마세요.</p>
        </div>
      </section>
    </div>
  )
}
