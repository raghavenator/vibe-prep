import { useCallback, useEffect, useRef, useState } from 'react'
import clips from '../data/clips.json'
import { clipName, sayable } from './say'
import { getState } from './store'

export { sentences } from './say'

const synth = typeof window === 'undefined' ? undefined : window.speechSynthesis
export const canSpeak = typeof window !== 'undefined'

// ---- recordings: the .NET questions and short answers, made by scripts/voice.mjs ----
const recorded = new Set<string>(clips)
const loading = new Map<string, Promise<Blob>>() // the few most recent, so the next sentence is ready in time
function clip(text: string): Promise<Blob> | undefined {
  const name = clipName(text)
  if (getState().settings.device || !recorded.has(name)) return
  const had = loading.get(name)
  if (had) return had
  const got = fetch(`${import.meta.env.BASE_URL}voice/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(`Recording ${r.status}`); return r.blob() })
  got.catch(() => loading.delete(name))
  loading.set(name, got)
  if (loading.size > 8) loading.delete(loading.keys().next().value!)
  return got
}
// One player for everything: phones only let a player start by itself once a tap has started it.
const player = typeof Audio === 'undefined' ? undefined : new Audio()
const HUSH = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA=='
let unlocked = false
function quiet() {
  if (!player) return
  player.onended = player.onerror = null
  player.pause()
}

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
let release: (() => void) | undefined // tells whoever is reading that someone else has started
/** Reads parts in order. `at` is the part being read, or -1. A number is a pause in seconds. */
export function useReader(onEnd?: () => void) {
  const [at, setAt] = useState(-1)
  const me = useRef(Symbol()), timer = useRef<ReturnType<typeof setTimeout>>(undefined), run = useRef(0)
  const ended = useRef(onEnd)
  ended.current = onEnd
  const stop = useCallback(() => {
    run.current++
    clearTimeout(timer.current)
    if (owner === me.current) { owner = undefined; synth?.cancel(); quiet() }
    setAt(-1)
  }, [])
  const read = useCallback((parts: (string | number)[], from = 0) => {
    if (owner !== me.current) release?.()
    release = () => { run.current++; clearTimeout(timer.current); setAt(-1) }
    synth?.cancel()
    quiet()
    if (player && !unlocked) { player.src = HUSH; player.play().then(() => { unlocked = true }, () => {}) }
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
      const sound = clip(p), after = parts.slice(i + 1).find((x) => typeof x === 'string')
      if (sound && player) {
        if (after) clip(after)
        let url = '', over = false
        const done = (ok: boolean) => { if (over) return; over = true; URL.revokeObjectURL(url); if (id !== run.current) return; if (ok) go(i + 1); else device(i, p) }
        sound.then((blob) => {
          if (id !== run.current || owner !== me.current) { if (id === run.current) setAt(-1); return }
          url = URL.createObjectURL(blob)
          player.onended = () => done(true)
          player.onerror = () => done(false)
          player.src = url
          player.defaultPlaybackRate = player.playbackRate = getState().settings.rate ?? 1
          player.play().catch(() => done(false))
        }, () => done(false))
        return
      }
      device(i, p)
    }
    /** The device's own voice, for text with no recording. */
    const device = (i: number, p: string) => {
      if (!synth) { go(i + 1); return }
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
