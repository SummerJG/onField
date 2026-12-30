import type { Photo } from '../data/types'
import { STUDENT_SHEET, VISIT_SHEET, columns, guideSheet, sheetOf, visitColumns, type Row } from './columns'
import type { Sheet } from './importer'

/** claude.ai 미리보기 안에서는 파일 내려받기가 막혀 있다. */
export const canDownload = import.meta.env.MODE !== 'single'

export async function readWorkbook(file: File): Promise<Sheet[]> {
  const { default: read } = await import('read-excel-file/browser')
  return (await read(file, { worker: false } as never)) as unknown as Sheet[]
}
export async function saveWorkbook(name: string, students: Row[], visits: Row[], today = '') {
  const { default: write } = await import('write-excel-file/browser')
  await write([sheetOf(STUDENT_SHEET, columns, students), sheetOf(VISIT_SHEET, visitColumns, visits), guideSheet(today)] as never, { fontFamily: '맑은 고딕', fontSize: 10 } as never).toFile(name)
}

const MAX = 1000
/** 긴 변 1000px 이하 JPEG로 줄인다. 읽을 수 없는 형식이면 거부된다. */
export async function toPhoto(file: File, name = file.name.normalize('NFC').replace(/\.[^.]+$/, '')): Promise<Photo> {
  const src = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = src
    await img.decode()
    const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k))
    const g = c.getContext('2d')!
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
    return { name, url: c.toDataURL('image/jpeg', 0.86) }
  } finally { URL.revokeObjectURL(src) }
}
export async function toPhotos(files: File[]) {
  const done = await Promise.allSettled(files.map((f) => toPhoto(f)))
  return { photos: done.flatMap((d) => (d.status === 'fulfilled' ? [d.value] : [])), failed: files.filter((_, i) => done[i].status === 'rejected').map((f) => f.name) }
}

/** 예시 파일을 실제로 올린 것과 똑같은 File 객체로 만든다. 누르기 전에는 읽지 않는다. */
const samples = import.meta.glob<string>('../../samples/**/*.{xlsx,jpg}', { query: '?inline', import: 'default' })
export async function sampleFiles(): Promise<File[]> {
  return Promise.all(Object.entries(samples).filter(([p]) => !p.includes('blank')).map(async ([path, get]) => {
    const [head, body] = (await get()).split(',')
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
    return new File([bytes], path.split('/').pop()!, { type: /data:([^;]+)/.exec(head)?.[1] })
  }))
}
