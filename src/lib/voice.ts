import { useCallback, useEffect, useRef, useState } from 'react'
import { getState } from './store'

const synth = typeof window === 'undefined' ? undefined : window.speechSynthesis
export const canSpeak = !!synth

/** Code and symbols, spelled the way people say them. */
export function sayable(text: string): string {
  return text
    .replace(/`/g, '')
    .replace(/\bC#/g, 'C sharp').replace(/ASP\.NET/g, 'A S P dot net').replace(/(^|[^\w])\.NET\b/g, '$1dot net')
    .replace(/(\w)<([A-Za-z, ]+)>/g, '$1 of $2').replace(/<>/g, ' of T')
    .replace(/\bint\?/g, 'nullable int').replace(/\bstring\?/g, 'nullable string').replace(/\?\?/g, 'double question mark')
    .replace(/\s==\s/g, ' double equals ').replace(/\s\+=\s?/g, ' plus equals ').replace(/=>/g, ' goes to ')
    .replace(/\bI\/O\b/g, 'I O').replace(/\bN\+1\b/g, 'N plus one').replace(/\bO\((\w)\)/g, 'O of $1')
    .replace(/(^|\s)\.(?=[A-Z])/g, '$1dot ').replace(/([a-z])\.(?=[A-Z])/g, '$1 dot ').replace(/\(\)/g, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\bthrow;/g, 'throw, on its own,').replace(/\bthrow ex;/g, 'throw ex,')
    .replace(/~/g, '').replace(/_/g, ' ').replace(/ - /g, ', ').replace(/\s+/g, ' ').trim()
}
export const sentences = (text: string) => text.match(/[^.!?]+(?:[.!?](?=\S)[^.!?]*)*[.!?]*["')]*\s*/g)?.map((x) => x.trim()).filter(Boolean) ?? [text]

export const voices = () => (synth?.getVoices() ?? []).filter((v) => /^en/i.test(v.lang))
/** The nicest English voice on this device, unless one was chosen. */
function voice(): SpeechSynthesisVoice | undefined {
  const list = voices(), chosen = list.find((v) => v.voiceURI === getState().settings.voice)
  const score = (v: SpeechSynthesisVoice) => (/natural|neural|premium|enhanced/i.test(v.name) ? 4 : 0) + (/google|samantha|aria|jenny|daniel/i.test(v.name) ? 2 : 0) + (v.lang.replace('_', '-') === navigator.language ? 1 : 0)
  return chosen ?? [...list].sort((a, b) => score(b) - score(a))[0]
}
export function useVoices() {
  const [list, set] = useState(voices)
  useEffect(() => { const on = () => set(voices()); synth?.addEventListener?.('voiceschanged', on); on(); return () => synth?.removeEventListener?.('voiceschanged', on) }, [])
  return list
}

let owner: symbol | undefined // one voice at a time
/** Reads parts in order. `at` is the part being read, or -1. A number is a pause in seconds. */
export function useReader(onEnd?: () => void) {
  const [at, setAt] = useState(-1)
  const me = useRef(Symbol()), timer = useRef<ReturnType<typeof setTimeout>>(undefined), run = useRef(0)
  const ended = useRef(onEnd)
  ended.current = onEnd
  const stop = useCallback(() => {
    run.current++
    clearTimeout(timer.current)
    if (owner === me.current) { owner = undefined; synth?.cancel() }
    setAt(-1)
  }, [])
  const read = useCallback((parts: (string | number)[], from = 0) => {
    if (!synth) return
    synth.cancel()
    clearTimeout(timer.current)
    owner = me.current
    const id = ++run.current
    const go = (i: number) => {
      if (id !== run.current) return
      if (owner !== me.current) { setAt(-1); return }
      if (i >= parts.length) { owner = undefined; setAt(-1); ended.current?.(); return }
      setAt(i)
      const p = parts[i]
      if (typeof p === 'number') { timer.current = setTimeout(() => go(i + 1), p * 1000); return }
      const text = sayable(p), u = new SpeechSynthesisUtterance(text), v = voice()
      if (v) { u.voice = v; u.lang = v.lang }
      u.rate = getState().settings.rate ?? 1
      let over = false
      const next = () => { if (over) return; over = true; clearTimeout(timer.current); go(i + 1) }
      u.onend = next
      u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') next() }
      // Some browsers never report the end. Don't get stuck there.
      timer.current = setTimeout(next, 4000 + (text.length * 130) / u.rate)
      synth.speak(u)
    }
    // Chrome drops speech started in the same moment as cancel().
    timer.current = setTimeout(() => go(from), 60)
  }, [])
  useEffect(() => stop, [stop])
  return { at, speaking: at >= 0, read, stop }
}
