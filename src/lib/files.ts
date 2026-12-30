import type { Bundle, Photo } from '../data/types'
import { STUDENT_SHEET, VISIT_SHEET, columns, guideSheet, sheetOf, visitColumns, type Row } from './columns'
import { realToday } from './derive'
import { parseSheets, type Parsed, type Sheet } from './importer'

type Saver = { save(f: { filename: string; data: Blob }): Promise<unknown> }
/** claude.ai 미리보기 안에서는 브라우저의 내려받기가 막혀 있어 미리보기가 제공하는 방법을 쓴다. */
export async function saveBlob(name: string, blob: Blob) {
  const host = (window as unknown as { claude?: { use(n: string): Promise<Saver | null> } }).claude
  if (host) {
    const d = await host.use('downloads')
    if (!d) throw new Error('downloads unavailable')
    await d.save({ filename: name, data: blob })
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

export type Opened = { books: { name: string; sheets: Sheet[] }[]; images: File[]; problems: { where: string; text: string }[] }
/** 확장자가 없거나 바뀐 파일도 있어서 이름 대신 내용으로 종류를 판단한다. zip은 풀어서 안의 파일을 읽는다. */
export async function openFiles(files: File[]): Promise<Opened> {
  const out: Opened = { books: [], images: [], problems: [] }
  const fail = (f: File, text: string) => out.problems.push({ where: f.name, text })
  for (const f of files) {
    try {
      const h = new Uint8Array(await f.slice(0, 12).arrayBuffer()), is = (...b: number[]) => b.every((x, i) => h[i] === x)
      if (is(0xff, 0xd8) || is(0x89, 0x50, 0x4e, 0x47) || (is(0x52, 0x49, 0x46, 0x46) && h[8] === 0x57)) { out.images.push(f); continue }
      if (is(0xd0, 0xcf)) { fail(f, '예전 형식(.xls)이거나 암호가 걸린 파일입니다. 엑셀에서 암호를 풀고 .xlsx로 다시 저장해 주세요.'); continue }
      if (!is(0x50, 0x4b)) { fail(f, /\.xlsx$/i.test(f.name) ? '엑셀 내용을 읽을 수 없습니다. 문서 보안 프로그램이 적용된 파일이라면 해제한 뒤 올려 주세요.' : '엑셀(.xlsx)이나 사진 파일이 아닙니다.'); continue }
      const { unzipSync } = await import('fflate')
      const bytes = new Uint8Array(await f.arrayBuffer()), names: string[] = []
      const inner = unzipSync(bytes, { filter: (x) => { names.push(x.name); return /\.(xlsx|jpe?g|png|webp)$/i.test(x.name) && !/^(__MACOSX|xl)\//.test(x.name) && x.originalSize < 3e7 } })
      if (names.some((n) => n.startsWith('xl/'))) {
        const { default: read } = await import('read-excel-file/browser')
        out.books.push({ name: f.name, sheets: (await read(new Blob([bytes]) as File, { worker: false } as never)) as unknown as Sheet[] })
      } else {
        const more = await openFiles(Object.entries(inner).map(([n, b]) => new File([b as BlobPart], n.split('/').pop()!)))
        out.books.push(...more.books); out.images.push(...more.images); out.problems.push(...more.problems)
        if (!Object.keys(inner).length) fail(f, '압축 파일 안에 엑셀이나 사진이 없습니다.')
      }
    } catch (e) { fail(f, `파일을 열 수 없습니다. 엑셀에서 다시 저장한 뒤 올려 주세요. (${e instanceof Error ? e.message : '알 수 없는 오류'})`) }
  }
  return out
}
export async function saveWorkbook(name: string, students: Row[], visits: Row[], today = '') {
  const { default: write } = await import('write-excel-file/browser')
  const blob = await write([sheetOf(STUDENT_SHEET, columns, students), sheetOf(VISIT_SHEET, visitColumns, visits), guideSheet(today)] as never, { fontFamily: '맑은 고딕', fontSize: 10 } as never).toBlob()
  await saveBlob(name, blob)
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

export interface Pics { id: Record<string, string>; field: Record<string, Photo[]> }
/** 올린 파일을 읽어 학생 자료와 사진으로 바꾼다. 첫 방문의 자동 적용과 학생 등록 화면이 함께 쓴다. */
export async function readImport(files: File[], known: Bundle[]): Promise<{ p: Parsed; pics: Pics; n: number; unreadable: boolean }> {
  const { books, images, problems } = await openFiles(files)
  const p: Parsed = books.length ? parseSheets(books.flatMap((b) => b.sheets), realToday(), known) : { bundles: [], visits: [], errors: [], warnings: [] }
  p.errors.push(...problems)
  const pics: Pics = { id: {}, field: {} }
  let n = 0
  // 사진은 파일 이름의 학번으로 학생을 찾는다. 같은 학번이 여러 학년도에 있으면 최근 학년도로 연결한다.
  const byNumber = new Map([...known, ...p.bundles].sort((a, b) => a.student.year - b.student.year).map((b) => [b.student.number, b.student.id]))
  for (const f of images) {
    const m = /^(\d+)(?:[\s_-]+(.+))?\.\w+$/.exec(f.name.normalize('NFC')), id = m && byNumber.get(m[1])
    if (!id) { p.warnings.push({ where: f.name, text: '파일 이름의 학번과 맞는 학생이 없습니다.' }); continue }
    try {
      const photo = await toPhoto(f, m[2] ?? '증명사진')
      if (m[2]) (pics.field[id] ??= []).push(photo); else pics.id[id] = photo.url
      n++
    } catch { p.errors.push({ where: f.name, text: '사진을 읽을 수 없습니다. JPG나 PNG로 바꿔 주세요.' }) }
  }
  return { p, pics, n, unreadable: !books.length && !images.length }
}
