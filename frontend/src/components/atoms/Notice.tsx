export function Notice({ children, kind = 'error' }: { children: string; kind?: 'error' | 'success' }) {
  return <p className={`banner ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</p>
}
