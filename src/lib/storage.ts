/** 브라우저 저장소를 쓸 수 없는 환경에서도 앱이 멈추지 않게 감싼다. */
const memory = new Map<string, string>()
const PREFIX = 'onfield.v1.'

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key) ?? memory.get(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    const raw = memory.get(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  }
}
export function save(key: string, value: unknown) {
  const raw = JSON.stringify(value)
  memory.set(key, raw)
  try { localStorage.setItem(PREFIX + key, raw) } catch { /* 메모리에만 보관 */ }
}
export function remove(key: string) {
  memory.delete(key)
  try { localStorage.removeItem(PREFIX + key) } catch { /* 무시 */ }
}
