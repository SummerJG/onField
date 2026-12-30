import { useState, type FormEvent } from 'react'
import { Download, Lock } from 'lucide-react'
import key from '../data/download-key.json'
import type { Bundle } from '../data/types'
import { TODAY } from '../lib/derive'
import { saveWorkbook } from '../lib/files'
import { toRows, visitRows } from '../lib/importer'
import { derive } from '../lib/password'
import { useStore } from '../lib/store'
import { Sheet } from './ui'

/** 학생 명단은 받을 때마다 비밀번호를 확인한다. */
export function DownloadStudents({ bundles, className = 'btn-line' }: { bundles: Bundle[]; className?: string }) {
  const { visits, notify } = useStore()
  const [open, setOpen] = useState(false)
  const [word, setWord] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const close = () => { setOpen(false); setWord(''); setError('') }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!word || busy) return
    setBusy(true); setError('')
    try {
      if ((await derive(word, key.salt)) !== key.hash) { setError('관리자 비밀번호가 맞지 않습니다.'); setWord('') }
      else {
        await saveWorkbook(`onfield_학생명단_${TODAY}.xlsx`, toRows(bundles, TODAY), visitRows(visits, bundles), TODAY)
        close()
        notify(`학생 ${bundles.length}명의 엑셀을 내려받았습니다.`)
      }
    } catch { setError('파일을 내려받지 못했습니다. 다시 시도해 주세요.') }
    setBusy(false)
  }
  return (
    <>
      <button type="button" className={className} disabled={!bundles.length} onClick={() => setOpen(true)}><Download size={18} />학생 엑셀 받기</button>
      <Sheet open={open} onClose={close} label="학생 엑셀 받기">
        <form onSubmit={(e) => void submit(e)} className="p-6 md:p-8">
          <h2 className="flex items-center gap-2 pr-12 text-2xl font-bold tracking-tight"><Lock size={22} className="text-dusk" />학생 엑셀 받기</h2>
          <p className="mt-1.5 text-ink-2">학생 {bundles.length}명의 명단과 순회지도 기록을 받으려면 관리자 비밀번호가 필요합니다.</p>
          <label className="mt-5 block font-semibold">관리자 비밀번호<input id="download-password" type="password" autoComplete="off" autoFocus className="field mt-1 font-normal" value={word} aria-invalid={!!error} aria-describedby="download-error" onChange={(e) => setWord(e.target.value)} /></label>
          <p id="download-error" role="alert" className="mt-2 min-h-6 text-rose">{error}</p>
          <div className="mt-3 flex justify-end gap-2"><button type="button" className="btn-line" onClick={close}>취소</button><button className="btn-ink" disabled={!word || busy}>{busy ? '확인하는 중' : '내려받기'}</button></div>
        </form>
      </Sheet>
    </>
  )
}
