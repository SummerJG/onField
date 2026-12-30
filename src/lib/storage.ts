/** 브라우저 저장소를 쓸 수 없는 환경에서도 앱이 멈추지 않게 감싼다. */
const memory = new Map<string, string>()
const PREFIX = 'onfield.v3.'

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

/** 사진은 크기 때문에 IndexedDB에 둔다. 쓸 수 없으면 새로고침할 때까지만 남는다. */
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('onfield', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('files')
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
})
export async function loadFiles<T>(key: string): Promise<T | undefined> {
  try {
    const db = await open()
    return await new Promise((ok) => { const r = db.transaction('files').objectStore('files').get(key); r.onsuccess = () => ok(r.result as T); r.onerror = () => ok(undefined) })
  } catch { return undefined }
}
export async function saveFiles(key: string, value: unknown) {
  try { (await open()).transaction('files', 'readwrite').objectStore('files').put(value, key) } catch { /* 저장하지 않음 */ }
}
