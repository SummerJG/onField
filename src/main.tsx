import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './index.css'
import App from './App'
import { StoreProvider } from './lib/store'

// 글꼴 서버가 느리거나 막혀도 화면이 먼저 뜨도록 글꼴은 나중에 붙인다.
const font = document.createElement('link')
font.rel = 'stylesheet'
font.href = 'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css'
document.head.append(font)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <StoreProvider><App /></StoreProvider>
    </MotionConfig>
  </StrictMode>,
)
