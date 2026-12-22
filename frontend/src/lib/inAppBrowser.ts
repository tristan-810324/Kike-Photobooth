// Nakikilala ang mga in-app browser (Messenger, Facebook, Instagram, Android WebView).
// Sa mga ito, blangko ang Google sign-in popup kaya hindi ito makakapag-sign in. Kailangang buksan sa totoong browser.

const IN_APP_PATTERN = /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|Snapchat|Twitter|; wv\)|\bwv\b/i

export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false
  return IN_APP_PATTERN.test(navigator.userAgent)
}

export function isAndroid(): boolean {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
}

// Sa Android, binubuksan ng intent link ang page sa Chrome, kahit galing sa Messenger.
// Sa ibang device, kopyahin na lang ang link at buksan sa browser.
export function openInChromeHref(): string {
  const { host, pathname, search, hash } = window.location
  return `intent://${host}${pathname}${search}${hash}#Intent;scheme=https;package=com.android.chrome;end`
}
