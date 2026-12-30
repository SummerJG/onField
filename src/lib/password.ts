/** 서버가 없는 시연판의 비밀번호 확인. 화면에서 막는 장치이며, 실제 학생 자료를 지키려면 서버에서 확인해야 한다. */
const bytes = (s: string) => new TextEncoder().encode(s)
export async function derive(word: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', bytes(word.normalize('NFC')), 'PBKDF2', false, ['deriveBits'])
  const out = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salt), iterations: 600_000 }, key, 256)
  return Array.from(new Uint8Array(out), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** 가입할 때 정한 비밀번호는 원문 대신 해시로만 보관한다. */
export async function makeKey(word: string) {
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  return { salt, hash: await derive(word, salt) }
}
