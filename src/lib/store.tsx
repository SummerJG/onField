import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import adminKey from '../data/download-key.json'
import { teachers } from '../data/members'
import type { Certificate, Dataset, MemberStatus, Photo, Teacher, Visit, VisitStudent } from '../data/types'
import { TODAY, hydrate, realToday } from './derive'
import { agreementKey, markDoc, sampleAgreement, type Docs } from './docs'
import { applyImport, type Parsed } from './importer'
import { readImport, sampleFiles } from './files'
import { derive, makeKey } from './password'
import { reportKey, sampleReports, type Reports } from './reports'
import { load, loadFiles, remove, save, saveFiles } from './storage'

export type LoginResult = 'ok' | 'none' | 'password' | 'role' | 'pending' | 'blocked'
export interface Photos { id: Record<string, string>; field: Record<string, Photo[]>; cover: Record<string, string>; visit: Record<string, Photo[]> }
const noPhotos: Photos = { id: {}, field: {}, cover: {}, visit: {} }
interface Store {
  members: Teacher[]; me?: Teacher; data: Dataset; visits: Visit[]; photos: Photos; reports: Reports; docs: Docs; ready: boolean; toast?: string
  login(role: Teacher['role'], email: string, password: string): Promise<LoginResult>
  logout(): void
  signup(name: string, email: string, password: string): Promise<'approved' | 'pending' | 'exists'>
  setMember(id: string, status: MemberStatus): void
  preapprove(email: string): boolean
  importData(p: Parsed, overwrite: boolean, photos?: Pick<Photos, 'id' | 'field'>): void
  clearData(): void
  addVisit(v: Omit<Visit, 'id'>, photos: Photo[], report?: File): void
  /** 다시 올리면 관리자가 새로 읽어야 하므로 읽음 표시를 지운다. */
  submitReport(visitId: string, internshipId: string, file: File): void
  readReport(visitId: string, internshipId: string): void
  setCerts(studentId: string, certs: Certificate[]): void
  addDoc(key: string, file: File): void
  removeDoc(key: string, id: string): void
  setIdPhoto(studentId: string, url: string): void
  addField(studentId: string, photos: Photo[]): void
  setCover(studentId: string, url: string): void
  notify(msg: string): void
}
const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!
const norm = (e: string) => e.trim().toLowerCase()
const addPhotos = (old: Photo[] = [], more: Photo[]) => [...old, ...more.filter((p) => !old.some((o) => o.url === p.url))]

export function StoreProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<Teacher[]>(() => load('accounts', teachers))
  const [data, setData] = useState<Dataset>(() => load('data', { bundles: [] }))
  const [visits, setVisits] = useState<Visit[]>(() => load('visits', []))
  const [photos, setPhotos] = useState<Photos | null>(null)
  const [reports, setReports] = useState<Reports | null>(null)
  const [docs, setDocs] = useState<Docs | null>(null)
  const [meId, setMeId] = useState<string | null>(() => load<string | null>('session', null))
  // 처음 온 사람에게는 예시 엑셀과 사진을 적용해 보여 준다. 한 번 비운 뒤에는 다시 채우지 않는다.
  const [ready, setReady] = useState(() => data.bundles.length > 0 || load('seeded', false))
  const started = useRef(false)
  const [toast, setToast] = useState<string>()
  // 아래 화면들이 그려지기 전에 표를 먼저 채운다.
  useMemo(() => hydrate(data), [data])

  useEffect(() => { void loadFiles<Docs>('docs').then((p) => setDocs((now) => now ?? p ?? {})) }, [])
  useEffect(() => { if (docs) void saveFiles('docs', docs) }, [docs])
  useEffect(() => { void loadFiles<Reports>('reports').then((p) => setReports((now) => now ?? p ?? {})) }, [])
  useEffect(() => { if (reports) void saveFiles('reports', reports) }, [reports])
  useEffect(() => { void loadFiles<Photos>('photos').then((p) => setPhotos((now) => now ?? p ?? noPhotos)) }, [])
  useEffect(() => {
    if (ready || started.current) return
    started.current = true
    void (async () => {
      try {
        const { p, pics } = await readImport(await sampleFiles(), [])
        const next = applyImport({ bundles: [] }, [], p, false)
        const { number, ...paper } = await sampleAgreement()
        const it = next.data.bundles.find((b) => b.student.number === number)?.internships[0]
        const key = it && agreementKey(it.id)
        setData(key ? markDoc(next.data, key, true) : next.data); setDocs(key ? { [key]: [paper] } : {})
        setVisits(next.visits); setPhotos({ ...noPhotos, ...pics })
        const files: Reports = {}
        for (const f of await sampleReports()) {
          const ids = next.data.bundles.find((b) => b.student.number === f.number)?.internships.map((i) => i.id) ?? []
          for (const v of next.visits) for (const x of v.students) if (x.submittedAt && ids.includes(x.internshipId)) files[reportKey(v.id, x.internshipId)] = { name: f.name, blob: f.blob, at: x.submittedAt }
        }
        setReports(files)
        save('seeded', true)
      } catch { setToast('예시 학생을 불러오지 못했습니다. 새로고침해 주세요.') }
      setReady(true)
    })()
  }, [ready])
  useEffect(() => save('accounts', members), [members])
  useEffect(() => save('data', data), [data])
  useEffect(() => save('visits', visits), [visits])
  useEffect(() => { if (photos) void saveFiles('photos', photos) }, [photos])
  useEffect(() => save('session', meId), [meId])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(undefined), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const value = useMemo<Store>(() => {
    const nextId = () => `TCH-${String(Math.max(...members.map((m) => Number(m.id.slice(4)))) + 1).padStart(6, '0')}`
    const mark = (visitId: string, internshipId: string, change: Partial<VisitStudent>) =>
      setVisits((all) => all.map((v) => v.id !== visitId ? v : { ...v, students: v.students.map((s) => s.internshipId !== internshipId ? s : { ...s, ...change }) }))
    const edit = (f: (p: Photos) => Photos) => setPhotos((p) => f(p ?? noPhotos))
    return {
      members, data, visits, photos: photos ?? noPhotos, reports: reports ?? {}, docs: docs ?? {}, ready, toast,
      // 승인이 취소되면 열려 있던 화면도 곧바로 닫힌다.
      me: members.find((m) => m.id === meId && m.status === '승인'),
      async login(role, email, password) {
        const m = members.find((x) => x.email === norm(email))
        if (!m || m.status === '미가입') return 'none'
        // 따로 정한 비밀번호가 없는 예시 회원은 관리자 비밀번호와 같은 값을 쓴다.
        const k = m.key ?? adminKey
        if ((await derive(password, k.salt)) !== k.hash) return 'password'
        if (m.role !== role) return 'role'
        if (m.status === '승인 대기') return 'pending'
        if (m.status !== '승인') return 'blocked'
        setMeId(m.id)
        return 'ok'
      },
      logout: () => setMeId(null),
      async signup(name, email, password) {
        const e = norm(email)
        const found = members.find((m) => m.email === e)
        if (found && found.status !== '미가입') return 'exists'
        const key = await makeKey(password)
        if (found) {
          setMembers(members.map((m) => (m === found ? { ...m, name: name.trim(), status: '승인', key } : m)))
          return 'approved'
        }
        // 가입은 교사만 할 수 있다. 관리자 권한은 가입으로 얻을 수 없다.
        setMembers([...members, { id: nextId(), name: name.trim(), email: e, role: '교사', status: '승인 대기', requestedAt: realToday(), key }])
        return 'pending'
      },
      setMember: (id, status) => setMembers(members.map((m) => (m.id === id ? { ...m, status } : m))),
      preapprove(email) {
        const e = norm(email)
        if (members.some((m) => m.email === e)) return false
        setMembers([...members, { id: nextId(), name: '', email: e, role: '교사', status: '미가입' }])
        return true
      },
      importData(p, overwrite, more) {
        const next = applyImport(data, visits, p, overwrite)
        setData(next.data); setVisits(next.visits)
        if (more) edit((x) => ({
          ...x,
          // 이미 등록된 증명사진은 덮어쓰기를 골랐을 때만 바꾼다.
          id: overwrite ? { ...x.id, ...more.id } : { ...more.id, ...x.id },
          field: { ...x.field, ...Object.fromEntries(Object.entries(more.field).map(([k, v]) => [k, addPhotos(x.field[k], v)])) },
        }))
      },
      clearData() { save('seeded', true); setData({ bundles: [] }); setVisits([]); setPhotos(noPhotos); setReports({}); setDocs({}); remove('draft') },
      addVisit(v, pics, report) {
        const id = `VIS:${v.companyId}|${v.date}|${v.teacherId}|${Date.now()}`
        setVisits([...visits, { ...v, id, students: report ? v.students.map((x) => ({ ...x, submittedAt: TODAY })) : v.students }])
        if (report) setReports((x) => ({ ...x, ...Object.fromEntries(v.students.map((e) => [reportKey(id, e.internshipId), { name: report.name.normalize('NFC'), blob: report, at: TODAY }])) }))
        if (pics.length) edit((x) => ({ ...x, visit: { ...x.visit, [id]: pics } }))
      },
      submitReport(visitId, internshipId, file) {
        setReports((x) => ({ ...x, [reportKey(visitId, internshipId)]: { name: file.name.normalize('NFC'), blob: file, at: TODAY } }))
        mark(visitId, internshipId, { submittedAt: TODAY, confirmedAt: undefined })
      },
      readReport: (visitId, internshipId) => mark(visitId, internshipId, { confirmedAt: TODAY }),
      // 엑셀로 내려받을 때 쓰는 자료를 바로 고치므로 받은 파일에도 그대로 들어간다.
      setCerts: (id, certificates) => setData((d) => ({ ...d, bundles: d.bundles.map((b) => (b.student.id === id ? { ...b, certificates } : b)) })),
      addDoc(key, file) {
        const by = members.find((m) => m.id === meId)?.name ?? ''
        setDocs((x) => ({ ...x, [key]: [...(x?.[key] ?? []), { id: `${Date.now()}`, name: file.name.normalize('NFC'), blob: file, at: TODAY, by }] }))
        setData((d) => markDoc(d, key, true))
      },
      removeDoc(key, id) {
        const left = (docs?.[key] ?? []).filter((f) => f.id !== id)
        setDocs((x) => ({ ...x, [key]: left }))
        if (!left.length) setData((d) => markDoc(d, key, false))
      },
      setIdPhoto: (id, url) => edit((x) => ({ ...x, id: { ...x.id, [id]: url } })),
      addField: (id, pics) => edit((x) => ({ ...x, field: { ...x.field, [id]: addPhotos(x.field[id], pics) } })),
      setCover: (id, url) => edit((x) => ({ ...x, cover: { ...x.cover, [id]: url } })),
      notify: setToast,
    }
  }, [members, data, visits, photos, reports, docs, ready, meId, toast])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
