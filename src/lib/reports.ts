/** 교사가 올린 순회지도 보고서 파일. 검사, 미리보기 변환, 예시 파일을 다룬다. */
export interface ReportFile { name: string; blob: Blob; at: string }
export type Reports = Record<string, ReportFile>
export const reportKey = (visitId: string, internshipId: string) => `${visitId}#${internshipId}`
export const REPORT_TYPES = '.pdf,.hwp,.hwpx,.doc,.docx,.jpg,.jpeg,.png'
const MAX = 20 * 1024 * 1024
const ext = (name: string) => name.split('.').pop()!.toLowerCase()

/** 문제가 있으면 이유를, 없으면 undefined를 돌려준다. */
export function checkReport(f: File) {
  if (!REPORT_TYPES.split(',').includes(`.${ext(f.name)}`)) return 'PDF, 한글, 워드, 사진(JPG·PNG) 파일만 올릴 수 있습니다.'
  if (!f.size) return '내용이 없는 파일입니다.'
  if (f.size > MAX) return '20MB보다 작은 파일을 올려 주세요.'
}

export type Preview = { images: string[]; more?: number } | { text: string } | { none: string }
const readXml = (bytes: Uint8Array) => new DOMParser().parseFromString(new TextDecoder().decode(bytes), 'application/xml')

export async function previewReport({ name, blob }: ReportFile): Promise<Preview> {
  const kind = ext(name)
  if (kind === 'jpg' || kind === 'jpeg' || kind === 'png') return { images: [await toUrl(new Blob([blob], { type: kind === 'png' ? 'image/png' : 'image/jpeg' }))] }
  if (kind === 'pdf') return pdf(blob)
  if (kind === 'docx' || kind === 'hwpx') {
    const { unzipSync } = await import('fflate')
    const want = kind === 'docx' ? /^word\/document\.xml$/ : /^Contents\/section\d+\.xml$/
    const parts = unzipSync(new Uint8Array(await blob.arrayBuffer()), { filter: (f) => want.test(f.name) && f.originalSize < 3e7 })
    const text = Object.keys(parts).sort().flatMap((k) => [...readXml(parts[k]).getElementsByTagNameNS('*', 'p')].map((p) =>
      // 표 안의 문단이 바깥 문단에 한 번 더 들어가지 않게 자기 글자만 모은다.
      [...p.getElementsByTagNameNS('*', 't')].filter((t) => { let n = t.parentElement; while (n && n.localName !== 'p') n = n.parentElement; return n === p }).map((t) => t.textContent).join(''))).filter((t) => t.trim()).join('\n')
    return text ? { text } : { none: '화면에 보여 줄 글이 없습니다. 파일을 내려받아 확인해 주세요.' }
  }
  return { none: '이 형식은 화면에서 바로 볼 수 없습니다. 내려받아 확인해 주세요. PDF로 올리면 화면에서 바로 보입니다.' }
}
const toUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(r.error); r.readAsDataURL(b) })

const PAGES = 10
async function pdf(blob: Blob): Promise<Preview> {
  // 별도 작업 스레드가 막힌 환경에서도 열리도록 같은 스레드에서 처리한다.
  const [lib, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.min.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs')])
  ;(globalThis as Record<string, unknown>).pdfjsWorker = worker
  const task = lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) })
  try {
    const doc = await task.promise
    const images: string[] = []
    for (let n = 1; n <= Math.min(PAGES, doc.numPages); n++) {
      const page = await doc.getPage(n), base = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: 1400 / base.width })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width; canvas.height = viewport.height
      await page.render({ canvas, viewport }).promise
      images.push(canvas.toDataURL('image/jpeg', 0.88))
    }
    return { images, more: Math.max(0, doc.numPages - PAGES) }
  } finally { void task.destroy() }
}

const samples = import.meta.glob<string>('../../samples/reports/*.pdf', { query: '?inline', import: 'default' })
/** 예시 보고서. 파일 이름의 학번으로 학생을 찾는다. */
export const sampleReports = () => Promise.all(Object.entries(samples).map(async ([path, get]) => {
  const bytes = Uint8Array.from(atob((await get()).split(',')[1]), (c) => c.charCodeAt(0)), name = path.split('/').pop()!
  return { number: /^\d+/.exec(name)?.[0] ?? '', name, blob: new Blob([bytes], { type: 'application/pdf' }) }
}))
