import { useEffect, useState } from 'react'
import { Download, FileText, Trash2, Upload } from 'lucide-react'
import { fmt } from '../lib/derive'
import type { DocFile } from '../lib/docs'
import { saveBlob } from '../lib/files'
import { REPORT_TYPES, checkReport, previewReport, type Preview, type ReportFile } from '../lib/reports'
import { useStore } from '../lib/store'

export function DownloadFile({ file }: { file: ReportFile }) {
  const { notify } = useStore()
  return <button type="button" className="btn-line px-3" onClick={() => void saveBlob(file.name, file.blob).catch(() => notify('파일을 내려받지 못했습니다.'))}><Download size={17} />내려받기</button>
}

/** 올린 파일의 내용을 화면에 그대로 보여 준다. */
export function FileBody({ file }: { file: ReportFile }) {
  const [view, setView] = useState<Preview>()
  useEffect(() => {
    let on = true
    setView(undefined)
    previewReport(file).catch((): Preview => ({ none: '파일을 화면에 표시하지 못했습니다. 내려받아 확인해 주세요.' })).then((v) => { if (on) setView(v) })
    return () => { on = false }
  }, [file])
  return (
    <div className="mt-4" aria-live="polite">
      <p className="mb-3 text-[14px] break-all text-ink-2">{file.name}</p>
      {!view ? <p className="py-10 text-center text-ink-2">파일을 여는 중입니다</p>
        : 'images' in view ? <div className="grid gap-3">{view.images.map((u, i) => <img key={i} src={u} alt={`${file.name} ${i + 1}쪽`} className="w-full rounded-lg border border-line shadow-sm" />)}{!!view.more && <p className="text-ink-2">나머지 {view.more}쪽은 내려받아 확인해 주세요.</p>}</div>
        : 'text' in view ? <><p className="mb-2 text-[14px] text-ink-2">글만 표시합니다. 표와 서식은 내려받아 확인해 주세요.</p><div className="rounded-xl border border-line p-5 whitespace-pre-wrap">{view.text}</div></>
        : <p className="rounded-xl bg-lemon-soft p-4">{view.none}</p>}
    </div>
  )
}

export const FileView = ({ title, file }: { title: string; file: ReportFile }) => (
  <article className="px-4 pt-6 pb-8 md:px-9">
    <div className="flex flex-wrap items-center gap-3 pr-14"><h2 className="text-xl font-bold tracking-tight">{title}</h2><DownloadFile file={file} /></div>
    <FileBody file={file} />
  </article>
)

/** 파일 목록과 올리기 단추. who는 화면 낭독기가 어느 칸인지 알 수 있게 붙이는 이름이다. */
export function FileShelf({ k, who, onOpen }: { k: string; who: string; onOpen: (f: DocFile) => void }) {
  const { me, docs, addDoc, removeDoc, notify } = useStore()
  const [asking, setAsking] = useState('')
  const files = docs[k] ?? []
  const upload = (input: HTMLInputElement) => {
    const f = input.files?.[0]
    input.value = ''
    if (!f) return
    const problem = checkReport(f)
    if (problem) return notify(problem)
    addDoc(k, f)
    notify(`${who} 파일을 올렸습니다.`)
  }
  return (
    <div className="grid gap-2">
      {files.map((f) => (
        <div key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-dusk-soft px-3.5 py-2.5">
          <FileText size={18} className="shrink-0 text-dusk" />
          <p className="min-w-0 flex-1 basis-40"><b className="block font-semibold break-all">{f.name}</b><span className="num text-[13px] text-ink-2">{fmt(f.at)} · {f.by}</span></p>
          <button type="button" className="btn-line px-3" aria-label={`${f.name} 열람`} onClick={() => onOpen(f)}>열람</button>
          {(me!.role === '관리자' || f.by === me!.name) && (asking === f.id
            ? <span className="flex gap-1.5"><button type="button" className="btn-line px-3 text-rose" onClick={() => { removeDoc(k, f.id); setAsking(''); notify('파일을 지웠습니다.') }}>지우기</button><button type="button" autoFocus className="btn-line px-3" onClick={() => setAsking('')}>취소</button></span>
            : <button type="button" className="grid size-11 place-items-center rounded-xl text-ink-2 hover:bg-white hover:text-rose" aria-label={`${f.name} 지우기`} title="지우기" onClick={() => setAsking(f.id)}><Trash2 size={17} /></button>)}
        </div>
      ))}
      <label className="btn w-fit cursor-pointer border border-line bg-white px-3 hover:bg-well has-focus-visible:outline-2"><Upload size={17} />{files.length ? '파일 더 올리기' : '파일 올리기'}<input type="file" accept={REPORT_TYPES} className="sr-only" aria-label={`${who} 파일 올리기`} onChange={(e) => upload(e.target)} /></label>
    </div>
  )
}
