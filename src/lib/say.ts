// How text is spoken. scripts/voice.mjs uses this file too, so it imports nothing.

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

/** The same, with the respellings the recorded voice needs. */
export const forRecording = (text: string) => sayable(text)
  .replace(/\basync/gi, 'eh sync').replace(/\bA S P\b/g, 'A.S.P.').replace(/\bDI\b/g, 'D.I.').replace(/\bIL\b/g, 'I.L.').replace(/\bPLINQ\b/g, 'P LINQ')
  .replace(/\benum(s?)\b/g, 'ee-num$1').replace(/\bRedis\b/g, 'Reddis').replace(/\btry\/catch\b/g, 'try catch').replace(/\bIAction\b/g, 'I Action').replace(/(\w)\/(\w)/g, '$1, $2')

/** A recording's file name. It comes from the words spoken, so changed text never plays an old recording. */
export function clipName(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (const ch of forRecording(text)) { const c = ch.codePointAt(0)!; a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36)
}
