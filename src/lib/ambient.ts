// Rain and a fire, made from filtered noise so there is nothing to download.
let ctx: AudioContext | undefined
let stopNow: (() => void) | undefined
export type Sound = 'off' | 'rain' | 'fire'

export function play(sound: Sound) {
  stopNow?.()
  stopNow = undefined
  if (sound === 'off') return
  ctx ??= new AudioContext()
  void ctx.resume()
  const c = ctx, out = c.createGain()
  out.gain.setValueAtTime(0, c.currentTime)
  out.gain.linearRampToValueAtTime(1, c.currentTime + 1.5)
  out.connect(c.destination)

  const buffer = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = sound === 'rain' ? white * 0.5 + last * 2 : last * 3.5 }
  const noise = c.createBufferSource(), filter = c.createBiquadFilter(), level = c.createGain()
  noise.buffer = buffer; noise.loop = true
  filter.type = 'lowpass'; filter.frequency.value = sound === 'rain' ? 1400 : 420
  level.gain.value = sound === 'rain' ? 0.09 : 0.22
  noise.connect(filter).connect(level).connect(out)
  noise.start()

  let timer: ReturnType<typeof setTimeout>
  const crackle = () => {
    const pop = c.createBufferSource(), band = c.createBiquadFilter(), g = c.createGain()
    pop.buffer = buffer; band.type = 'bandpass'; band.frequency.value = 900 + Math.random() * 2600; band.Q.value = 2
    g.gain.setValueAtTime(0.5 + Math.random() * 0.9, c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.03 + Math.random() * 0.05)
    pop.connect(band).connect(g).connect(out)
    pop.start(0, Math.random() * 3); pop.stop(c.currentTime + 0.1)
    timer = setTimeout(crackle, 60 + Math.random() * 500)
  }
  if (sound === 'fire') crackle()
  stopNow = () => { clearTimeout(timer); out.gain.setTargetAtTime(0, c.currentTime, 0.2); setTimeout(() => { noise.stop(); out.disconnect() }, 900) }
}
