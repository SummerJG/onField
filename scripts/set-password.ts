/** 학생 엑셀 내려받기 비밀번호를 바꾼다. 사용법: npm run password -- 새비밀번호 (비밀번호 자체는 저장하지 않는다) */
import { writeFileSync } from 'node:fs'
import { derive } from '../src/lib/password.ts'

const word = process.argv[2]
if (!word || word.length < 8) { console.error('8자 이상의 비밀번호를 적어 주세요. 예: npm run password -- 새비밀번호'); process.exit(1) }
const salt = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('hex')
writeFileSync(new URL('../src/data/download-key.json', import.meta.url), JSON.stringify({ salt, hash: await derive(word, salt) }, null, 2) + '\n')
console.log('비밀번호를 바꿨습니다. 다시 빌드하고 배포하면 적용됩니다.')
