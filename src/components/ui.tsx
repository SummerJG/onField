import { animate, AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { Row } from '../lib/derive'

const tone: Record<Row['status'], string> = {
  '실습 중': 'bg-sky-soft text-sky-deep',
  '실습 예정': 'border border-sky/60 bg-white text-sky-deep',
  '실습 종료': 'bg-[#e9ecef] text-ink-2',
  '취업 전환': 'bg-ink text-white',
  복교: 'bg-flag-soft text-flag-deep',
  '실습 전': 'border border-line bg-white text-ink-2',
}
export const Badge = ({ status }: { status: Row['status'] }) => (
  <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap ${tone[status]}`}>{status}</span>
)

export function CountUp({ value }: { value: number }) {
  const still = useReducedMotion()
  const [n, set] = useState(still ? value : 0)
  const from = useRef(0)
  useEffect(() => {
    if (still) return set(value)
    const c = animate(from.current, value, { duration: 0.9, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => { from.current = x; set(Math.round(x)) } })
    return () => c.stop()
  }, [value, still])
  return <span className="num">{n}</span>
}

export function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-r-[4px] bg-[#e9ecef]" role="img" aria-label={label}>
      <motion.div className="h-full rounded-r-[4px] bg-sky" initial={{ width: 0 }} animate={{ width: `${value * 100}%` }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
    </div>
  )
}

/** 화면 위에 뜨는 패널과 창. Esc로 닫히고, 닫으면 원래 위치로 초점이 돌아간다. */
export function Sheet({ open, onClose, label, side, children }: { open: boolean; onClose: () => void; label: string; side?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const back = document.activeElement as HTMLElement | null
    box.current?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab' || !box.current) return
      const f = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select,textarea')].filter((x) => x.offsetParent)
      if (!f.length) return
      const first = f[0], last = f[f.length - 1], at = document.activeElement
      if (e.shiftKey && (at === first || at === box.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus() }
    }
    addEventListener('keydown', key)
    document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', key); document.body.style.overflow = ''; back?.focus?.() }
  }, [open])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className={`fixed inset-0 z-40 flex bg-ink/45 ${side ? 'justify-end' : 'items-end justify-center sm:items-center sm:p-6'}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div
            ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label}
            className={`relative overflow-y-auto bg-white outline-none ${side ? 'h-full w-full max-w-[860px]' : 'max-h-[94dvh] w-full max-w-[760px] rounded-t-3xl sm:rounded-3xl'}`}
            initial={side ? { x: 60, opacity: 0 } : { y: 28, opacity: 0 }} animate={{ x: 0, y: 0, opacity: 1 }} exit={side ? { x: 60, opacity: 0 } : { y: 28, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          >
            <button type="button" onClick={onClose} aria-label="닫기" className="absolute top-4 right-4 z-10 grid size-11 place-items-center rounded-full bg-white/80 text-ink hover:bg-white"><X size={20} /></button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="rounded-2xl bg-well px-6 py-12 text-center"><p className="font-semibold">{title}</p>{children && <div className="mt-1 text-ink-2">{children}</div>}</div>
)
