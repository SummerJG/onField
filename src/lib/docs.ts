/** 기업, 복교, 협약서 화면에서 올리는 파일. 열쇠 하나에 파일 여러 개를 둘 수 있다. */
import type { Dataset } from '../data/types'
import type { ReportFile } from './reports'

export interface DocFile extends ReportFile { id: string; by: string }
export type Docs = Record<string, DocFile[]>
const SEP = '\n'
export const companyKey = (companyId: string) => ['com', companyId].join(SEP)
export const agreementKey = (internshipId: string) => ['agr', internshipId].join(SEP)
export const returnKey = (internshipId: string, name: string) => ['ret', internshipId, name].join(SEP)

/** 파일이 생기거나 없어지면 제출 여부도 맞춘다. 엑셀에 '제출'로 적힌 것은 파일을 지워도 그대로 둔다. */
export function markDoc(data: Dataset, key: string, has: boolean): Dataset {
  const [kind, id, name] = key.split(SEP)
  if (kind === 'com') return data
  return { ...data, bundles: data.bundles.map((b) => {
    if (!b.internships.some((i) => i.id === id)) return b
    if (kind === 'agr') {
      const own = `AGF:${id}`
      if (!has) return { ...b, agreements: b.agreements.filter((a) => a.id !== own) }
      return b.agreements.some((a) => a.internshipIds.includes(id)) ? b : { ...b, agreements: [...b.agreements, { id: own, internshipIds: [id], fileName: '' }] }
    }
    return { ...b, returns: b.returns.map((r) => r.internshipId !== id ? r : { ...r, docs: r.docs.map((d) => d.name !== name ? d : has ? (d.done ? d : { ...d, done: true, byFile: true }) : d.byFile ? { name, done: false } : d) }) }
  }) }
}

const samples = import.meta.glob<string>('../../samples/agreements/*.pdf', { query: '?inline', import: 'default' })
/** 예시 채용협약서. 파일 이름의 학번으로 학생을 찾는다. */
export async function sampleAgreement(): Promise<DocFile & { number: string }> {
  const [path, get] = Object.entries(samples)[0], name = path.split('/').pop()!.normalize('NFC')
  const bytes = Uint8Array.from(atob((await get()).split(',')[1]), (c) => c.charCodeAt(0))
  return { id: 'sample', number: /^\d+/.exec(name)?.[0] ?? '', name, blob: new Blob([bytes], { type: 'application/pdf' }), at: '2026-12-04', by: '도민재' }
}
