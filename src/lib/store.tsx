import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { TODAY, demoVisits, teachers } from '../data/demo'
import type { MemberStatus, Photo, Teacher, Visit } from '../data/types'
import { fieldPhotos, idPhotos } from '../data/photos'
import { load, remove, save } from './storage'

export type LoginResult = 'ok' | 'none' | 'pending' | 'blocked'
interface Store {
  members: Teacher[]; me?: Teacher; visits: Visit[]; toast?: string
  login(email: string): LoginResult
  logout(): void
  signup(name: string, email: string): 'approved' | 'pending' | 'exists'
  setMember(id: string, status: MemberStatus): void
  preapprove(email: string): boolean
  addVisit(v: Omit<Visit, 'id'>): void
  setReport(visitId: string, internshipId: string, step: 'submit' | 'confirm'): void
  /** 사진은 시연판에서 저장하지 않으므로 새로고침하면 처음 상태로 돌아간다. */
  idPhoto: Record<string, string>; field: Record<string, Photo[]>; cover: Record<string, string>
  setIdPhoto(studentId: string, url: string): void
  addField(studentId: string, photos: Photo[]): void
  setCover(studentId: string, url: string): void
  notify(msg: string): void
  reset(): void
}
const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!
const norm = (e: string) => e.trim().toLowerCase()

export function StoreProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<Teacher[]>(() => load('members', teachers))
  const [visits, setVisits] = useState<Visit[]>(() => load('visits', demoVisits))
  const [meId, setMeId] = useState<string | null>(() => load<string | null>('me', null))
  const [idPhoto, setIds] = useState(idPhotos)
  const [field, setField] = useState(fieldPhotos)
  const [cover, setCovers] = useState<Record<string, string>>({})
  const [toast, setToast] = useState<string>()

  useEffect(() => save('members', members), [members])
  useEffect(() => save('visits', visits.map((v) => ({ ...v, photos: undefined }))), [visits])
  useEffect(() => save('me', meId), [meId])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(undefined), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const value = useMemo<Store>(() => {
    const nextId = () => `TCH-${String(Math.max(...members.map((m) => Number(m.id.slice(4)))) + 1).padStart(6, '0')}`
    return {
      members, visits, toast,
      // 승인이 취소되면 열려 있던 화면도 곧바로 닫힌다.
      me: members.find((m) => m.id === meId && m.status === '승인'),
      login(email) {
        const m = members.find((x) => x.email === norm(email))
        if (!m || m.status === '미가입') return 'none'
        if (m.status === '승인 대기') return 'pending'
        if (m.status !== '승인') return 'blocked'
        setMeId(m.id)
        return 'ok'
      },
      logout: () => setMeId(null),
      signup(name, email) {
        const e = norm(email)
        const found = members.find((m) => m.email === e)
        if (found?.status === '미가입') {
          setMembers(members.map((m) => (m === found ? { ...m, name: name.trim(), status: '승인' } : m)))
          return 'approved'
        }
        if (found) return 'exists'
        setMembers([...members, { id: nextId(), name: name.trim(), email: e, role: '교사', status: '승인 대기', requestedAt: TODAY }])
        return 'pending'
      },
      setMember: (id, status) => setMembers(members.map((m) => (m.id === id ? { ...m, status } : m))),
      preapprove(email) {
        const e = norm(email)
        if (members.some((m) => m.email === e)) return false
        setMembers([...members, { id: nextId(), name: '', email: e, role: '교사', status: '미가입' }])
        return true
      },
      addVisit(v) {
        const n = Math.max(0, ...visits.map((x) => Number(x.id.slice(4)))) + 1
        setVisits([...visits, { ...v, id: `VIS-${String(n).padStart(6, '0')}` }])
      },
      setReport: (visitId, internshipId, step) =>
        setVisits(visits.map((v) => v.id !== visitId ? v : {
          ...v, students: v.students.map((s) => s.internshipId !== internshipId ? s : { ...s, [step === 'submit' ? 'submittedAt' : 'confirmedAt']: TODAY }),
        })),
      idPhoto, field, cover,
      setIdPhoto: (id, url) => setIds({ ...idPhoto, [id]: url }),
      addField: (id, photos) => setField({ ...field, [id]: [...(field[id] ?? []), ...photos] }),
      setCover: (id, url) => setCovers({ ...cover, [id]: url }),
      notify: setToast,
      reset() {
        ;['members', 'visits', 'draft'].forEach(remove)
        setMembers(teachers); setVisits(demoVisits); setIds(idPhotos); setField(fieldPhotos); setCovers({}); setToast('시연 데이터를 처음 상태로 되돌렸습니다.')
      },
    }
  }, [members, visits, meId, toast, idPhoto, field, cover])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
