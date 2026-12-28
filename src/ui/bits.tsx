import { useEffect, useRef, useState, type ReactNode } from 'react'
import { doneElsewhere, useStore } from '../lib/store'
import { canListen, prose, useSpeech } from '../lib/speech'

const PATHS: Record<string, string> = {
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm6-3a6 6 0 0 1-12 0M12 18v3m-3 0h6',
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  chat: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  chart: 'M5 20V11m7 9V5m7 15v-6',
  check: 'm5 12.5 4.5 4.5L19 7.5', play: 'M8 5.5v13l10-6.5z', pause: 'M8 5v14M16 5v14', next: 'm9 5 7 7-7 7', prev: 'm15 5-7 7 7 7',
  undo: 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3', paste: 'M9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 4h6v3H9z',
  copy: 'M9 9h10v11H9zM5 15V4h10', timer: 'M12 8v5l3 2M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM10 2h4', sound: 'M5 10v4h3l5 4V6l-5 4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', help: 'M12 17v.01M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7v.5M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', video: 'M4 7h10v10H4zM14 10.5l6-3.5v10l-6-3.5', close: 'M6 6l12 12M18 6 6 18', out: 'M14 5h5v5M19 5l-8 8M17 14v5H5V7h5',
}
export const Icon = ({ name, size = 20 }: { name: string; size?: number }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
)

/** `code` in otherwise plain text. Everything stays text, never HTML. */
export const Rich = ({ text }: { text: string }) => (
  <>{text.split(/(`[^`]+`)/).map((p, i) => (p.length > 2 && p.startsWith('`') && p.endsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p))}</>
)

export function MicText({ value, onChange, placeholder, label, rows = 4, autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; label: string; rows?: number; autoFocus?: boolean }) {
  const now = useRef(value)
  now.current = value
  const { listening, interim, error, toggle } = useSpeech((t) => { now.current = prose(now.current, t); onChange(now.current) })
  const box = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { const b = box.current!; b.style.height = 'auto'; b.style.height = b.scrollHeight + 2 + 'px' }, [value])
  return (
    <div className="mictext">
      <textarea ref={box} aria-label={label} rows={rows} value={value} placeholder={placeholder} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} />
      {canListen && <button type="button" className={`mic small ${listening ? 'live' : ''}`} onClick={toggle} aria-pressed={listening} aria-label={listening ? 'Stop dictating' : 'Dictate'}><Icon name="mic" /></button>}
      {interim && <p className="interim">{interim}</p>}
      {error && <p className="warn">{error}</p>}
    </div>
  )
}

export function CopyButton({ text, children }: { text: () => string; children: ReactNode }) {
  const [state, set] = useState<'' | 'ok' | 'fail'>('')
  useEffect(() => { if (state) { const t = setTimeout(() => set(''), 2500); return () => clearTimeout(t) } }, [state])
  return (
    <button className="btn" onClick={() => navigator.clipboard.writeText(text()).then(() => set('ok'), () => set('fail'))}>
      <Icon name={state === 'ok' ? 'check' : 'copy'} /> <span aria-live="polite">{state === 'ok' ? 'Copied' : state === 'fail' ? 'Copying was blocked' : children}</span>
    </button>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current!.showModal() }, [])
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current!.close() }}>
      <div><header><h2>{title}</h2><button className="ghost" aria-label="Close" onClick={() => ref.current!.close()}><Icon name="close" /></button></header>{children}</div>
    </dialog>
  )
}

/** For problems done on LeetCode, and reviews and questions done in the chat with Muse. Shows nothing once it was finished here. */
export function DoneElsewhere({ keys, what }: { keys: string[]; what: string }) {
  const s = useStore(), label = keys[0]?.includes('|p|') ? 'Done in LeetCode' : 'Done in Muse'
  const left = keys.filter((k) => !s.done[k]), mine = keys.filter((k) => s.away?.[k])
  if (left.length) return <button className="btn elsewhere" aria-label={`${what}: ${label}`} onClick={() => doneElsewhere(left)}><Icon name="check" size={18} /> {label}</button>
  if (mine.length) return <button className="btn elsewhere on" aria-label={`${what}: undo ${label}`} onClick={() => doneElsewhere(mine, false)}>Undo</button>
  return null
}
