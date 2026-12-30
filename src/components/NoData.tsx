import { FileSpreadsheet } from 'lucide-react'
import pair from '../assets/pair.webp'
import { useStore } from '../lib/store'

export function NoData() {
  const admin = useStore().me!.role === '관리자'
  return (
    <section className="card relative overflow-hidden px-6 pt-9 pb-44 text-center md:pt-12">
      <h2 className="text-2xl font-bold tracking-tight">아직 등록된 학생이 없습니다</h2>
      <p className="mt-1.5 text-ink-2">{admin ? '학생 명단 엑셀을 올리면 이 화면이 채워집니다.' : '학생 등록은 관리자 계정에서 합니다. 관리자가 명단을 올리면 이 화면이 채워집니다.'}</p>
      {admin && <a href="#import" className="btn-ink mt-5"><FileSpreadsheet size={18} />학생 등록하러 가기</a>}
      <img src={pair} alt="" className="absolute bottom-0 left-1/2 w-[210px] -translate-x-1/2" />
    </section>
  )
}
