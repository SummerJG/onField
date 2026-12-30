import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Check, X } from 'lucide-react'
import { Empty } from '../components/ui'
import { fmtShort } from '../lib/derive'
import { useStore } from '../lib/store'

export default function Members() {
  const { members, me, setMember, preapprove, notify } = useStore()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const pending = members.filter((m) => m.status === '승인 대기')
  const rest = members.filter((m) => m.status !== '승인 대기')
  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!preapprove(email)) return setError('이미 등록된 이메일입니다.')
    notify('이메일을 미리 승인했습니다.'); setEmail(''); setError('')
  }
  return (
    <div className="mx-auto max-w-[1240px] px-5 py-7 md:px-9">
      <h1 className="text-[32px] leading-tight font-bold tracking-tight">회원 관리</h1>
      <p className="mt-1 text-ink-2">승인한 교사만 로그인할 수 있습니다. 학생은 가입할 수 없습니다.</p>
      <h2 className="mt-8 mb-3 text-lg font-bold">가입 신청 <span className="num">{pending.length}</span></h2>
      {pending.length === 0 && <Empty title="기다리는 신청이 없습니다" />}
      <ul className="grid gap-3 md:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {pending.map((m) => (
            <motion.li layout key={m.id} exit={{ opacity: 0, scale: 0.96 }} className="flex flex-wrap items-center gap-3 rounded-2xl bg-peony-soft p-4">
              <div className="min-w-0 flex-1 basis-40"><p className="font-bold">{m.name}</p><p className="text-ink-2">{m.email}</p>{m.requestedAt && <p className="num text-[13px] text-ink-2">{fmtShort(m.requestedAt)} 신청</p>}</div>
              <button type="button" className="btn-line" onClick={() => { setMember(m.id, '거절'); notify(`${m.name} 선생님의 신청을 거절했습니다.`) }}><X size={17} />거절</button>
              <button type="button" className="btn-ink" onClick={() => { setMember(m.id, '승인'); notify(`${m.name} 선생님을 승인했습니다.`) }}><Check size={17} />승인</button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <h2 className="mt-10 mb-2 text-lg font-bold">가입된 회원 <span className="num">{rest.filter((m) => m.status === '승인').length}</span></h2>
      <ul className="card px-5">
        {rest.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line py-3 last:border-0">
            <span className="w-24 font-semibold">{m.name || '가입 전'}</span><span className="min-w-0 flex-1 basis-44 text-ink-2">{m.email}</span>
            <span className="w-14">{m.role}</span><span className={`w-16 font-semibold ${m.status === '승인' ? 'text-dusk' : 'text-rose'}`}>{m.status}</span>
            <span className="w-28 text-right">{m.id !== me!.id && m.status !== '미가입' && <button type="button" className="btn-line px-3" onClick={() => setMember(m.id, m.status === '승인' ? '중지' : '승인')}>{m.status === '승인' ? '사용 중지' : '승인'}</button>}</span>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-10 max-w-xl">
        <label className="text-lg font-bold" htmlFor="pre-email">이메일 미리 승인</label>
        <p className="text-ink-2">등록해 두면 가입하자마자 로그인할 수 있습니다.</p>
        <div className="mt-3 flex gap-2"><input id="pre-email" type="email" required className="field" value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} placeholder="name@school.kr" /><button className="btn-ink shrink-0">등록</button></div>
        {error && <p role="alert" className="mt-2 text-rose">{error}</p>}
      </form>
    </div>
  )
}
