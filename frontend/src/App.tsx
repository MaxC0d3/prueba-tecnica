import { useEffect } from 'react'
import { useSession } from './auth/useSession'
import { useHashPage } from './routing/useHashPage'
import { RouteView } from './routing/RouteView'
import { SiteHeader } from './components/organisms/SiteHeader'
import { SiteFooter } from './components/organisms/SiteFooter'
import './App.css'
import './brand.css'

export default function App() {
  const session = useSession()
  const page = useHashPage()

  useEffect(() => {
    if (session.role && (page === 'login' || (page === 'users' && session.role !== 'admin'))) {
      window.location.hash = '#products'
    }
  }, [page, session.role])

  return <div className="site-layout">{SiteHeader}<RouteView session={session} page={page} />{SiteFooter}</div>
}
