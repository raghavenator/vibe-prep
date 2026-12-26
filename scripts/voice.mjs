// Records the .NET questions and short answers with Kokoro, a free voice that runs on this computer.
// Only needed after changing that text. Records what is missing and removes what is no longer used:
//   npm install --no-save kokoro-js @breezystack/lamejs
//   node scripts/voice.mjs
import fs from 'node:fs'
import { KokoroTTS } from 'kokoro-js'
import { Mp3Encoder } from '@breezystack/lamejs'
import { clipName, forRecording, sentences } from '../src/lib/say.ts'

const VOICE = 'af_heart', KBPS = 48
const root = new URL('..', import.meta.url), dir = new URL('public/voice/', root)
const cards = JSON.parse(fs.readFileSync(new URL('src/data/net.json', root), 'utf8'))
const texts = new Map(cards.flatMap((c) => [c.q, ...sentences(c.q), ...sentences(c.say)]).map((t) => [clipName(t), t]))
fs.mkdirSync(dir, { recursive: true })
for (const f of fs.readdirSync(dir)) if (!texts.has(f.replace('.mp3', ''))) fs.rmSync(new URL(f, dir))

/** Cuts the silence at both ends, leaving a breath. */
function trim(x, rate) {
  let from = 0, to = x.length
  while (from < to && Math.abs(x[from]) < 0.01) from++
  while (to > from && Math.abs(x[to - 1]) < 0.01) to--
  return x.slice(Math.max(0, from - rate * 0.06), Math.min(x.length, to + rate * 0.22))
}
function mp3(x, rate) {
  const pcm = Int16Array.from(x, (v) => Math.max(-1, Math.min(1, v)) * 32767), enc = new Mp3Encoder(1, rate, KBPS), out = []
  for (let i = 0; i < pcm.length; i += 1152) out.push(Buffer.from(enc.encodeBuffer(pcm.subarray(i, i + 1152))))
  out.push(Buffer.from(enc.flush()))
  return Buffer.concat(out)
}
const missing = [...texts].filter(([name]) => !fs.existsSync(new URL(`${name}.mp3`, dir)))
console.log(`${texts.size} clips, ${missing.length} to record`)
if (missing.length) {
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })
  for (const [i, [name, text]] of missing.entries()) {
    const said = forRecording(text), { audio, sampling_rate: rate } = await tts.generate(said, { voice: VOICE }), x = trim(audio, rate)
    const pace = said.length / (x.length / rate) // letters a second
    if (pace < 8 || pace > 24) console.log(`check ${name}: ${pace.toFixed(1)} letters/s, ${said}`)
    fs.writeFileSync(new URL(`${name}.mp3`, dir), mp3(x, rate))
    if (i % 50 === 49) console.log(`${i + 1} of ${missing.length}`)
  }
}
fs.writeFileSync(new URL('src/data/clips.json', root), JSON.stringify([...texts.keys()].sort()) + '\n')
