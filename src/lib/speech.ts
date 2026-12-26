import { useCallback, useEffect, useRef, useState } from 'react'

const Recognition: any = typeof window === 'undefined' ? undefined : (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
export const canListen = !!Recognition
const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)

let stopOther: (() => void) | undefined // only one microphone at a time

export function useSpeech(onPhrase: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const handler = useRef(onPhrase)
  handler.current = onPhrase
  const rec = useRef<any>(null)

  const stop = useCallback(() => {
    const r = rec.current
    rec.current = null
    setListening(false)
    setInterim('')
    r?.stop()
  }, [])

  const start = useCallback(() => {
    if (!Recognition) return
    stopOther?.()
    stopOther = stop
    setError('')
    const r = new Recognition()
    // Chrome on Android repeats earlier results in continuous mode, so there we listen phrase by phrase.
    r.continuous = !isAndroid
    r.interimResults = true
    r.lang = /^en/i.test(navigator.language) ? navigator.language : 'en-US'
    let used = 0
    r.onstart = () => { used = 0 }
    r.onresult = (e: any) => {
      let live = ''
      for (let i = used; i < e.results.length; i++) {
        const text = e.results[i][0].transcript.trim()
        if (e.results[i].isFinal) { used = i + 1; if (text) handler.current(text) }
        else live += ' ' + text
      }
      setInterim(live.trim())
    }
    r.onerror = (e: any) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      setError(
        e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked. Allow it for this site in your browser settings, then try again.'
        : e.error === 'network' ? 'Speech recognition needs a connection, and it can\'t reach one right now.'
        : e.error === 'audio-capture' ? 'No microphone found.'
        : `The microphone stopped (${e.error}).`)
      stop()
    }
    r.onend = () => { if (rec.current === r) { try { r.start() } catch { stop() } } } // browsers stop after silence
    rec.current = r
    try { r.start(); setListening(true) } catch { setError('The microphone could not start.'); stop() }
  }, [stop])

  useEffect(() => stop, [stop])
  return { listening, interim, error, start, stop, toggle: listening ? stop : start }
}

/** Spoken punctuation for written answers. */
export function prose(before: string, phrase: string): string {
  const text = phrase
    .replace(/\s*\b(?:full stop|period)\b/gi, '.').replace(/\s*\bcomma\b/gi, ',').replace(/\s*\bquestion mark\b/gi, '?')
    .replace(/\s*\bnew (?:line|paragraph)\b\s*/gi, '\n')
    .replace(/\bdot net\b/gi, '.NET').replace(/\bc sharp\b/gi, 'C#').replace(/\ba sink\b/gi, 'async').replace(/\bdb context\b/gi, 'DbContext')
  const fresh = !before.trim() || /[.?!\n]\s*$/.test(before)
  const t = fresh ? text.charAt(0).toUpperCase() + text.slice(1) : text
  return before + (!before || /\s$/.test(before) || /^[.,?\n]/.test(t) ? '' : ' ') + t
}
