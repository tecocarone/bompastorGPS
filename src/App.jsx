import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { I18nProvider } from './i18n'
import { WavesBackground, Spinner } from './components/Brand'

const Login = lazy(() => import('./pages/Login'))
const Admin = lazy(() => import('./pages/Admin'))
const Leader = lazy(() => import('./pages/Leader'))
const Participant = lazy(() => import('./pages/Participant'))

function Fallback() {
  return (
    <div className="page">
      <WavesBackground />
      <div className="container center grow stack"><Spinner /></div>
    </div>
  )
}

export default function App() {
  return (
    <I18nProvider initialLang="pt">
      <BrowserRouter>
        <Suspense fallback={<Fallback />}>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/leader/:groupId" element={<Leader />} />
            <Route path="/sala/:roomCode" element={<Participant />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </I18nProvider>
  )
}
