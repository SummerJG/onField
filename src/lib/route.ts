import { useEffect, useState } from 'react'

const read = () => decodeURIComponent(location.hash.slice(1)) || 'dashboard'
export const go = (to: string) => { location.hash = to }
export function useRoute() {
  const [r, set] = useState(read)
  useEffect(() => {
    const on = () => set(read())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return r
}
