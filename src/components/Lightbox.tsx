import { AnimatePresence, motion } from 'motion/react'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import type { Photo } from '../data/types'

const Ctx = createContext<(photos: Photo[], at?: number) => void>(() => {})
export const useLightbox = () => useContext(Ctx)

export function LightboxProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<{ photos: Photo[]; at: number } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const open = !!view
  const move = (n: number) => setView((v) => v && { ...v, at: (v.at + n + v.photos.length) % v.photos.length })
  useEffect(() => {
    if (!open) return
    const back = document.activeElement as HTMLElement | null
    box.current?.focus()
    // 아래에 열린 패널보다 먼저 키를 받아, Esc가 사진만 닫게 한다.
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setView(null)
      else if (e.key === 'ArrowLeft') move(-1)
      else if (e.key === 'ArrowRight') move(1)
      else if (e.key === 'Tab') {
        const f = [...box.current!.querySelectorAll('button')], i = f.indexOf(document.activeElement as HTMLButtonElement)
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus()
      } else return
      e.preventDefault(); e.stopImmediatePropagation()
    }
    addEventListener('keydown', key, true)
    return () => { removeEventListener('keydown', key, true); back?.focus?.() }
  }, [open])
  const p = view?.photos[view.at]
  const btn = 'grid size-12 place-items-center rounded-full bg-white/95 text-ink transition-transform hover:scale-105'
  return (
    <Ctx.Provider value={(photos, at = 0) => setView({ photos, at })}>
      {children}
      <AnimatePresence>
        {p && (
          <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${p.name} 확대 보기`} className="fixed inset-0 z-[60] grid place-items-center bg-[#111b33]/85 p-4 outline-none sm:p-16" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && setView(null)}>
            <motion.figure key={p.url} initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }}>
              <img src={p.url} alt={p.name} className="max-h-[74dvh] w-auto max-w-full min-w-[min(420px,78vw)] rounded-2xl bg-white object-contain" />
              <figcaption className="mt-3 text-center font-semibold text-white">{p.name}{view!.photos.length > 1 && ` · ${view!.at + 1}/${view!.photos.length}`}</figcaption>
            </motion.figure>
            <button type="button" aria-label="사진 닫기" className={`${btn} absolute top-4 right-4`} onClick={() => setView(null)}><X size={20} /></button>
            {view!.photos.length > 1 && <><button type="button" aria-label="이전 사진" className={`${btn} absolute bottom-6 left-6 sm:top-1/2 sm:bottom-auto`} onClick={() => move(-1)}><ChevronLeft /></button><button type="button" aria-label="다음 사진" className={`${btn} absolute right-6 bottom-6 sm:top-1/2 sm:bottom-auto`} onClick={() => move(1)}><ChevronRight /></button></>}
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  )
}

/** 4:3으로 통일한 현장 사진. 누르면 확대된다. */
export function FieldPhoto({ photo, onOpen, children }: { photo: Photo; onOpen: () => void; children?: ReactNode }) {
  return (
    <span className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-well">
      <button type="button" onClick={onOpen} aria-label={`${photo.name} 확대`} className="block size-full cursor-zoom-in focus-visible:-outline-offset-4"><img src={photo.url} alt={photo.name} className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" /></button>
      {children}
    </span>
  )
}
