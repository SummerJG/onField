/** 디자인 가이드에 포함된 예시 이미지. 실제 학생 사진을 저장소에 넣지 말 것. */
import copier from '../assets/office-copier.jpg'
import mentor from '../assets/office-mentor.jpg'
import phone from '../assets/office-phone.jpg'
import reading from '../assets/office-reading.jpg'
import typing from '../assets/office-typing.jpg'
import fPink from '../assets/id-f-pink.jpg'
import fWhite from '../assets/id-f-white.jpg'
import mBlue from '../assets/id-m-blue.jpg'
import mWhite from '../assets/id-m-white.jpg'
import type { Photo } from './types'

/** 강도윤, 고은별, 이가은, 이도현. 나머지 학생은 기본 이미지로 표시된다. */
export const idPhotos: Record<string, string> = {
  'STU-000001': mWhite, 'STU-000002': fWhite, 'STU-000025': fPink, 'STU-000026': mBlue,
}
export const fieldPhotos: Record<string, Photo[]> = {
  'STU-000025': [{ name: '전표 입력', url: typing }, { name: '서류 검토', url: reading }, { name: '문서 복사', url: copier }],
  'STU-000026': [{ name: '업무 지도', url: mentor }, { name: '전화 응대', url: phone }],
}
