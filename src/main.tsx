import '@fontsource-variable/baloo-2'
import '@fontsource-variable/jetbrains-mono'
import '@fontsource-variable/nunito'
import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { play, type Sound } from './lib/ambient'
import { storageFailed, today, useStore } from './lib/store'
import { QuestionsPage, ReviewPage } from './pages/daily'
import { Bank, ImportPage, Library, Progress, Today, usePasteToImport } from './pages/main'
import { ProblemPage } from './pages/ProblemPage'
import { Times } from './pages/times'
import './style.css'
import { Icon } from './ui/bits'

// Android's share sheet opens the app with ?text=…; move that out of the address bar straight away.
const shared = new URLSearchParams(location.search)
if (shared.has('text') || shared.has('title')) {
  sessionStorage.setItem('incoming', shared.get('text') || shared.get('title') || '')
  history.replaceState(null, '', location.pathname + '#/import')
}

// The .NET pages carry a lot of text, so they load on their own, soon after the start.
const loadNet = () => import('./pages/learn')
const Net = lazy(loadNet)
setTimeout(() => void loadNet().catch(() => {}), 2500)

const decode = (s: string) => { try { return decodeURIComponent(s) } catch { return s } }
const SOUNDS: Sound[] = ['off', 'rain', 'fire']

function App() {
  const [hash, setHash] = useState(location.hash)
  const [sound, setSound] = useState<Sound>('off')
  useStore()
  // A tab left open overnight turns to the new day by itself.
  const [, setDay] = useState(today)
  useEffect(() => { const t = setInterval(() => setDay(today()), 15000); return () => clearInterval(t) }, [])
  useEffect(() => { const on = () => { setHash(location.hash); scrollTo(0, 0) }; addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  const path = hash.replace(/^#\/?/, ''), [page = '', a = '', b = ''] = path.split('/')
  usePasteToImport(page === '')
  const nav: [string, string, string][] = [['', 'Today', 'home'], ['problems', 'Problems', 'list'], ['net', '.NET', 'chat'], ['progress', 'Progress', 'chart']]
  const view =
    page === 'p' ? <ProblemPage key={a} slug={a} title={b ? decode(b) : undefined} />
    : page === 'review' ? <ReviewPage key={a} day={a} />
    : page === 'questions' ? <QuestionsPage key={a} day={a} />
    : page === 'import' ? <ImportPage key={path} given={decode(path.slice(7))} />
    : page === 'problems' ? <Library /> : page === 'net' ? <Suspense fallback={<main className="page"><p className="soft">Opening .NET street...</p></main>}><Net path={path.split('/').slice(1)} /></Suspense>
    : page === 'bank' ? <Bank /> : page === 'progress' ? <Progress /> : page === 'times' ? <Times /> : <Today />
  return (
    <div className={`app ${page === 'p' ? 'full' : ''}`}>
      <header className="top">
        <a className="brand" href="#/"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M2 12 13 3l11 9v12H2z" fill="#6b4260" /><path d="M9 13h8v8H9z" fill="#ffc47a" /><path d="M13 13v8M9 17h8" stroke="#6b4260" strokeWidth="1.5" /></svg>Vibe Prep</a>
        <nav>{nav.map(([to, label, icon]) => <a key={to} href={`#/${to}`} aria-current={(page === 'bank' ? 'net' : page === 'times' ? 'problems' : page) === to ? 'page' : undefined}><Icon name={icon} /><span>{label}</span></a>)}</nav>
        <button className="ghost words" aria-label={`Background sound: ${sound}`} onClick={() => { const n = SOUNDS[(SOUNDS.indexOf(sound) + 1) % 3]; setSound(n); play(n) }}><Icon name="sound" /> {sound === 'off' ? 'Quiet' : sound === 'rain' ? 'Rain' : 'Fire'}</button>
      </header>
      {storageFailed && <p className="alert">This browser isn't saving your work, because its storage is full or blocked. Save a backup from Progress.</p>}
      {view}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
if ('serviceWorker' in navigator && import.meta.env.PROD) void navigator.serviceWorker.register('sw.js')
