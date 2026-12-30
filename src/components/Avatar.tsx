import noneF from '../assets/none-f.webp'
import noneM from '../assets/none-m.webp'
import type { Student } from '../data/types'
import { useStore } from '../lib/store'

/**
 * 증명사진. 크롭 기준: 카드와 프로필은 4:5, 작은 목록은 1:1, 얼굴이 위쪽 가운데 오도록 자른다.
 * size를 주면 작은 정사각형, 주지 않으면 부모 너비를 채우는 4:5 사진이 된다.
 */
export function Avatar({ student, size, ring, className = '' }: { student: Student; size?: number; ring?: boolean; className?: string }) {
  const url = useStore().photos.id[student.id]
  const f = student.gender === '여'
  return (
    <span
      className={`relative block shrink-0 overflow-hidden ${size ? 'rounded-[26%]' : 'aspect-[4/5] w-full'} ${url ? 'bg-white' : f ? 'bg-peony-soft' : 'bg-dusk-soft'} ${ring ? 'outline-[3px] outline-rose' : ''} ${className}`}
      style={size ? { width: size, height: size } : undefined}
    >
      {url ? <img src={url} alt={`${student.name} 증명사진`} className={`size-full object-cover ${size ? 'object-[50%_12%]' : 'object-top'}`} />
        : <img src={f ? noneF : noneM} alt={`${student.name}, 등록된 사진 없음`} className={size ? 'size-full object-contain pt-[6%]' : 'absolute inset-x-0 top-[12%] mx-auto w-[74%]'} />}
      {!url && !size && <span className="absolute inset-x-0 bottom-[7%] text-center text-[13px] font-semibold text-dusk" aria-hidden="true">No Image</span>}
      {url && <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_#1b2d551f]" />}
    </span>
  )
}
