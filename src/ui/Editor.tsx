import { indentWithTab, isolateHistory, lineComment, lineUncomment, redo, toggleComment, undo } from '@codemirror/commands'
import { python } from '@codemirror/lang-python'
import { HighlightStyle, StreamLanguage, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { csharp } from '@codemirror/legacy-modes/mode/clike'
import { setDiagnostics } from '@codemirror/lint'
import { Compartment, EditorState, Prec } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { basicSetup } from 'codemirror'
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { dictate } from '../lib/dictation'
import { isPython, type CompileError, type Lang } from '../lib/runner'
import { canListen, useSpeech } from '../lib/speech'
import { Icon, Sheet } from './bits'

export const csharpLang = StreamLanguage.define(csharp)
const colours = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.operatorKeyword, t.controlKeyword], color: '#f0a3a3' },
  { tag: [t.string, t.character], color: '#b9d6a3' },
  { tag: [t.number, t.bool, t.null, t.atom], color: '#ffc47a' },
  { tag: t.comment, color: '#a08c98', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.function(t.variableName))], color: '#f7dca6' },
  { tag: [t.typeName, t.className, t.standard(t.variableName)], color: '#b3c0f0' },
  { tag: [t.operator, t.punctuation, t.bracket], color: '#d8c3c6' },
])
const look = EditorView.theme({
  '&': { height: '100%', color: '#f6ebe1', backgroundColor: 'transparent', fontSize: '15px' },
  '.cm-scroller': { fontFamily: '"JetBrains Mono Variable", ui-monospace, Consolas, monospace', lineHeight: '1.6' },
  '.cm-content': { caretColor: '#ffc47a', paddingBlock: '10px' },
  '.cm-cursor': { borderLeftColor: '#ffc47a', borderLeftWidth: '2px' },
  '&.cm-focused': { outline: 'none' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { background: '#6a4a5e !important' },
  '.cm-gutters': { backgroundColor: 'transparent', color: '#8d7886', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#ffffff0a' },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: '#ffc47a33', outline: '1px solid #ffc47a66' },
  '.cm-tooltip': { backgroundColor: '#3a2c38', border: '1px solid #55424f', borderRadius: '8px' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#6a4a5e', color: '#fff' },
  '.cm-panels': { backgroundColor: '#2d222c', color: '#f6ebe1' },
}, { dark: true })

export interface EditorHandle { showErrors(list: CompileError[]): void }
const KEYS = ['⇥', '//', '(', ')', '[', ']', '{', '}', ':', ';', '=', '_', '"', '<', '>', '+', '-', '.', ',']

export function Editor({ value, lang, onChange, onRun, onSubmit, ref }: { value: string; lang: Lang; onChange: (v: string) => void; onRun: () => void; onSubmit: () => void; ref?: Ref<EditorHandle> }) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView>(null)
  const language = useRef(new Compartment())
  const calls = useRef({ onChange, onRun, onSubmit, lang })
  calls.current = { onChange, onRun, onSubmit, lang }
  const [heard, setHeard] = useState('')
  const [typed, setTyped] = useState('')
  const [help, setHelp] = useState(false)
  const [voice, setVoice] = useState(false)

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          Prec.highest(keymap.of([
            { key: 'Mod-Enter', run: () => (calls.current.onRun(), true) },
            // Visual Studio's chords. Ctrl+/ (toggle) comes with basicSetup.
            { key: 'Mod-k Mod-c', run: lineComment, preventDefault: true },
            { key: 'Mod-k Mod-u', run: lineUncomment, preventDefault: true },
            { key: 'Mod-Shift-Enter', run: () => (calls.current.onSubmit(), true) },
          ])),
          basicSetup, keymap.of([indentWithTab]), indentUnit.of('    '), look, Prec.high(syntaxHighlighting(colours)),
          language.current.of([]), matchMedia('(max-width: 860px)').matches ? EditorView.lineWrapping : [],
          EditorView.contentAttributes.of({ 'aria-label': 'Code editor', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }),
          EditorView.updateListener.of((u) => { if (u.docChanged) calls.current.onChange(u.state.doc.toString()) }),
        ],
      }),
    })
    ;(view as { current: EditorView | null }).current = v
    return () => v.destroy()
  }, [])
  useEffect(() => { view.current!.dispatch({ effects: language.current.reconfigure(isPython(lang) ? python() : csharpLang) }) }, [lang])
  useEffect(() => {
    const v = view.current!
    if (v.state.doc.toString() !== value) {
      // Land on the empty line inside the starter, ready to type or talk.
      const blank = /\n( {4,})(?=\n|$)/.exec(value)
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value }, selection: { anchor: blank ? blank.index + blank[0].length : value.length } })
    }
  }, [value])
  useEffect(() => { // same, on first load
    const v = view.current!, blank = /\n( {4,})(?=\n|$)/.exec(v.state.doc.toString())
    v.dispatch({ selection: { anchor: blank ? blank.index + blank[0].length : v.state.doc.length } })
  }, [])
  useImperativeHandle(ref, () => ({
    showErrors(list) {
      const v = view.current!
      v.dispatch(setDiagnostics(v.state, list.filter((e) => e.line > 0 && e.line <= v.state.doc.lines).map((e) => {
        const line = v.state.doc.line(e.line)
        const from = Math.min(line.from + Math.max(0, e.column - 1), line.to)
        return { from, to: line.to, severity: 'error' as const, message: e.message }
      })))
    },
  }), [])

  const speak = (phrase: string) => {
    const v = view.current!
    setHeard(phrase)
    const plain = phrase.toLowerCase().replace(/[.,!?]/g, '').trim()
    if (/^(undo|undo that|scratch that|undo it)$/.test(plain)) { undo(v); return }
    if (/^(redo|redo that)$/.test(plain)) { redo(v); return }
    if (/^(run|run it|run code|run the code|run my code)$/.test(plain)) { calls.current.onRun(); return }
    if (/^(submit|submit it|submit code|submit my code|hand it in|hand in)$/.test(plain)) { calls.current.onSubmit(); return }
    if (/^(stop listening|stop dictating|stop dictation)$/.test(plain)) { speech.stop(); return }
    const { from, to } = v.state.selection.main
    const old = v.state.doc.toString(), base = old.slice(0, from) + old.slice(to)
    const next = dictate({ text: base, pos: from }, phrase, calls.current.lang)
    let a = 0
    while (a < old.length && a < next.text.length && old[a] === next.text[a]) a++
    let b = 0
    while (b < old.length - a && b < next.text.length - a && old.at(-1 - b) === next.text.at(-1 - b)) b++
    v.dispatch({
      changes: { from: a, to: old.length - b, insert: next.text.slice(a, next.text.length - b) },
      selection: { anchor: next.pos }, scrollIntoView: true,
      annotations: isolateHistory.of('full'), // so "undo" takes back exactly one phrase
    })
  }
  const speech = useSpeech(speak)
  const key = (k: string) => {
    const v = view.current!
    if (k === '⇥') indentWithTab.run!(v)
    else if (k === '//') toggleComment(v)
    else v.dispatch(v.state.replaceSelection(k), { userEvent: 'input.type' })
    v.focus()
  }

  return (
    <div className="editor">
      <div className="cm" ref={host} />
      <div className="keys" role="toolbar" aria-label="Symbols">{KEYS.map((k) => <button key={k} aria-label={k === '⇥' ? 'Indent' : k === '//' ? 'Comment or uncomment' : k} onPointerDown={(e) => e.preventDefault()} onClick={() => key(k)}>{k === '//' && isPython(lang) ? '#' : k}</button>)}</div>
      <div className={`voice ${speech.listening ? 'live' : ''}`}>
        <button className={`mic ${speech.listening ? 'live' : ''}`} aria-pressed={speech.listening} onClick={() => { if (canListen) speech.toggle(); else setVoice(true) }}><Icon name="mic" size={22} /><span>{speech.listening ? 'Listening' : 'Talk code'}</span></button>
        <p aria-live="polite" className={speech.listening || heard || speech.error || !canListen ? '' : 'idle'}>{speech.error ? <span className="warn">{speech.error}</span> : speech.interim ? <em>{speech.interim}</em> : heard ? <>Heard: “{heard}”</> : speech.listening ? 'Try “for i in range length of nums, new line”' : canListen ? 'Say it, and it lands indented.' : 'This browser can\'t listen. Use the text box with your keyboard\'s mic.'}</p>
        <button className="ghost" aria-label="Undo last phrase" onClick={() => undo(view.current!)}><Icon name="undo" /></button>
        <button className="ghost" aria-label="Write a phrase instead" aria-expanded={voice} onClick={() => setVoice(!voice)}><Icon name="chat" /></button>
        <button className="ghost" aria-label="Voice and shortcuts help" onClick={() => setHelp(true)}><Icon name="help" /></button>
      </div>
      {voice && (
        <form className="phrase" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) speak(typed); setTyped('') }}>
          <input id="phrase" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="if need in seen new line" aria-label="Phrase to turn into code" autoCapitalize="off" />
          <button className="btn">Write it</button>
        </form>
      )}
      {help && <VoiceHelp lang={lang} onClose={() => setHelp(false)} />}
    </div>
  )
}

const SHORTCUTS = [
  ['Ctrl+K, Ctrl+C', 'Comment the selected lines'], ['Ctrl+K, Ctrl+U', 'Uncomment them'], ['Ctrl+/', 'Comment or uncomment'],
  ['Tab / Shift+Tab', 'Indent or outdent'], ['Alt+Up / Down', 'Move the line'], ['Shift+Alt+Down', 'Copy the line down'], ['Ctrl+Shift+K', 'Delete the line'],
  ['Ctrl+D', 'Select the next match'], ['Ctrl+F', 'Find and replace'], ['Ctrl+Enter', 'Try it'], ['Ctrl+Shift+Enter', 'Hand it in'],
]

function VoiceHelp({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const py = isPython(lang)
  const show = (say: string) => { const d = dictate({ text: 'nums target seen best price low stack node queue left right need\n', pos: 65 }, say, lang); return d.text.slice(65).trimEnd() }
  const rows: [string, string[]][] = [
    ['Lines and blocks', ['if left is less than right new line', py ? 'for i in range length of nums new line' : 'for i in range nums dot length new line', 'for each price in nums new line', 'while left is less than right new line']],
    ['Values', [py ? 'seen equals empty dictionary' : 'var seen equals new dictionary of int to int', py ? 'max length equals zero' : 'int max length equals zero', 'best equals max of best and price minus low', 'left plus equals one', 'if nums at left equals target']],
    ['Calls', [py ? 'stack dot append node' : 'stack dot push node', py ? 'define helper with node and depth new line' : 'call helper with node and left', 'node equals quote hello quote']],
  ]
  return (
    <Sheet title="Voice and shortcuts" onClose={onClose}>
      <p>Talk in normal phrases and pause whenever you like. “New line” finishes the line for you: it closes brackets{py ? ', adds the colon and indents' : ', adds the semicolon or opens the braces, and indents'}. Names already in your code are recognised.</p>
      {rows.map(([title, list]) => <section key={title}><h3>{title}</h3>{list.map((s) => <div className="say" key={s}><span>{s}</span><pre>{show(s)}</pre></div>)}</section>)}
      <section><h3>Moving around</h3>
        <p><b>end block</b> steps out one level. <b>else</b> lines up with its if. <b>go to line 5</b>, <b>end of line</b>, <b>delete line</b>, <b>delete word</b>, <b>close</b> (nearest bracket).</p>
        <p><b>undo</b> or <b>scratch that</b> takes back the last phrase. <b>run code</b>, <b>hand it in</b> and <b>stop listening</b> work too.</p>
        <p><b>camel case</b> / <b>snake case</b> before a new name picks its style.</p></section>
      <section><h3>Keyboard shortcuts</h3>
        <dl className="shortcuts">{SHORTCUTS.map(([keys, what]) => <div key={keys}><dt>{keys}</dt><dd>{what}</dd></div>)}</dl></section>
      <p className="soft">Your browser does the listening. Chrome and Safari may send the audio to Google or Apple to turn it into words. Turning words into code happens on your device.</p>
    </Sheet>
  )
}
