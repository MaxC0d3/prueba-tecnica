import { useSyncExternalStore } from 'react'

export type Page = 'login' | 'register' | 'products' | 'users'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function getHash() {
  return window.location.hash
}

export function useHashPage(): Page {
  const hash = useSyncExternalStore(subscribe, getHash, () => '#login')
  return hash === '#users' ? 'users' : hash === '#products' ? 'products' : hash === '#register' ? 'register' : 'login'
}
