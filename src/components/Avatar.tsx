import type { Student } from '../data/types'

/** 가상 학생의 사진 자리를 채우는 그림. 실제 운영에서는 학생 사진으로 바뀐다. */
const hair = ['#22262e', '#3a2b25', '#4d382c', '#2b2f3d']
const skin = ['#f7d3b8', '#f2c5a3', '#fadcc6']
const ground = ['#bfe3f6', '#ffd9bd', '#d8dee6', '#cfe9e4', '#ffe6a8']

const boy = [
  'M27 45C24 25 36 16 51 16c16 0 25 11 22 29-3-8-8-12-13-13-10 4-21 3-27 1-3 3-5 7-6 12Z',
  'M27 46C22 28 33 14 52 15c17 1 25 14 21 31-2-7-5-11-9-14-7 1-13-1-17-5-4 5-10 6-14 6-3 3-5 7-6 13Z',
  'M28 44c-3-17 7-28 22-28s25 11 22 28c-2-5-4-9-6-11H34c-3 2-5 6-6 11Z',
]
const girlBack = ['M23 78c-3-20-3-62 27-62s30 42 27 62c-9 4-45 4-54 0Z', 'M24 62C20 32 30 15 50 15s30 17 26 47c-8 5-44 5-52 0Z', 'M30 40C28 24 37 16 50 16s22 8 20 24ZM66 20c10-7 18 2 13 12-3 6-10 4-14-2Z']
const girlFront = ['M28 46c0-17 8-27 22-27s22 10 22 27c-3-9-9-14-16-17-8 8-18 11-28 17Z', 'M28 44c0-16 8-25 22-25s22 9 22 25c-2-4-3-6-5-8H33c-2 2-4 4-5 8Z', 'M28 45c0-17 9-27 22-27s22 10 22 27c-4-8-12-14-22-15-10 1-18 7-22 15Z']

export function Avatar({ student, size = 44, ring, className = '' }: { student: Student; size?: number; ring?: boolean; className?: string }) {
  const n = Number(student.id.slice(4))
  const h = hair[(n * 7) % 4], sk = skin[(n * 5) % 3], g = ground[(n * 3) % 5], v = (n * 11) % 3
  const f = student.gender === '여'
  return (
    <span className={`relative inline-block shrink-0 overflow-hidden rounded-[28%] ${ring ? 'ring-[3px] ring-flag' : ''} ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" role="img" aria-label={`${student.name} 학생`} className="block">
        <rect width="100" height="100" fill={g} />
        {f && <path d={girlBack[v]} fill={h} />}
        <path d="M14 102c1-21 15-29 36-29s35 8 36 29Z" fill="#10223a" />
        <path d="M42 60h16v14c0 5-16 5-16 0Z" fill={sk} />
        <path d="M42 66c5 4 11 4 16 0v4c-5 4-11 4-16 0Z" fill="#000" opacity=".1" />
        <path d="m39 73 11 12 11-12 5 3-12 18h-8L34 76Z" fill="#fff" />
        <path d="m47 86 3-3 3 3-1 14h-4Z" fill="#ff7a1a" />
        <circle cx="28.500" cy="48" r="4" fill={sk} /><circle cx="71.500" cy="48" r="4" fill={sk} />
        <path d="M29 42c0-14 8-20 21-20s21 6 21 20c0 16-9 26-21 26S29 58 29 42Z" fill={sk} />
        <path d={f ? girlFront[v] : boy[v]} fill={h} />
        <circle cx="41.500" cy="48" r="2.200" fill="#22262e" /><circle cx="58.500" cy="48" r="2.200" fill="#22262e" />
        <path d="M44.500 57c3 3 8 3 11 0" fill="none" stroke="#a8543a" strokeWidth="1.800" strokeLinecap="round" />
      </svg>
    </span>
  )
}
