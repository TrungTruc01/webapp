import type { Auth } from 'firebase/auth'
import { RecaptchaVerifier } from 'firebase/auth'

declare global {
  interface Window { recaptchaVerifier?: RecaptchaVerifier }
}

function ensureContainer(): HTMLDivElement {
  const id = 'recaptcha-container'
  let el = document.getElementById(id)
  if (!el) {
    el = document.createElement('div')
    el.id = id
    el.style.position = 'fixed'
    el.style.bottom = '8px'
    el.style.right = '8px'
    el.style.opacity = '0'
    el.style.pointerEvents = 'none'
    el.style.zIndex = '1000'
    document.body.appendChild(el)
  }
  return el as HTMLDivElement
}

export async function getRecaptchaVerifier(auth: Auth): Promise<RecaptchaVerifier> {
  if (window.recaptchaVerifier) return window.recaptchaVerifier
  const container = ensureContainer()

  // Dev only: ẩn badge reCAPTCHA để không che UI (KHÔNG dùng cho production)
  try {
    // @ts-ignore
    if (import.meta && import.meta.env && import.meta.env.MODE !== 'production') {
      const styleId = 'hide-recaptcha-badge-style'
      if (!document.getElementById(styleId)) {
        const s = document.createElement('style')
        s.id = styleId
        s.textContent = `.grecaptcha-badge{opacity:0!important;pointer-events:none!important}`
        document.head.appendChild(s)
      }
    }
  } catch {}

  try {
    // INVISIBLE mode: container should not block UI
    container.style.opacity = '0'
    container.style.pointerEvents = 'none'
    const verifier = new RecaptchaVerifier(auth, container, { size: 'invisible' })
    await verifier.render()
    window.recaptchaVerifier = verifier
    return verifier
  } catch (_err) {
    // Fallback: visible reCAPTCHA v2
    container.style.opacity = '1'
    container.style.pointerEvents = 'auto'
    container.style.width = '304px'
    container.style.height = '78px'
    const verifier = new RecaptchaVerifier(auth, container, { size: 'normal' })
    await verifier.render()
    window.recaptchaVerifier = verifier
    return verifier
  }
}

export function resetRecaptcha() {
  if (window.recaptchaVerifier) {
    try { window.recaptchaVerifier.clear() } catch {}
    window.recaptchaVerifier = undefined
  }
}


