// What the interviewers say. Mostly ordinary, now and then a little funny, never mean.
export type Who = 'priya' | 'marcus' | 'yuki' | 'dana'
export type Kind = 'problem' | 'review' | 'questions'
/** One moment: a line, or a short exchange. */
export type Bit = [Who, string][]

export const HELLO: Bit[] = [
  [['priya', 'Hi! Thanks for making the time today.'], ['marcus', 'Hey, good to meet you.'], ['priya', 'We can see your screen. Start whenever you\'re ready.']],
  [['dana', 'Hello! Can you hear us all right?'], ['yuki', 'Hi there. No rush at all today.'], ['dana', 'Great, your screen\'s up. Take it away.']],
  [['marcus', 'Hey! Glad we could find a time.'], ['dana', 'Hi! Grab some water if you need it.'], ['priya', 'Lovely. The floor is yours.']],
]

const ANY: Bit[] = [
  [['priya', 'Take your time. Thinking quietly is fine too.']],
  [['yuki', 'Feel free to think out loud.']],
  [['dana', 'If I look down, I\'m just taking notes. Good ones.']],
  [['marcus', 'You can ask us questions at any point.']],
  [['priya', 'There\'s no trick here, by the way.']],
  [['yuki', 'Mm-hm.']],
  [['dana', 'That makes sense so far.']],
  [['marcus', 'Could you say a bit more about that?']],
  [['priya', 'Carry on, I\'m following.']],
  [['yuki', 'What made you go that way?']],
  [['dana', 'How would you explain this to a new teammate?']],
  [['marcus', '...'], ['priya', 'Marcus, you\'re on mute.'], ['marcus', 'Sorry! I said "nice". It was worth the wait.']],
  [['dana', 'Sorry, that\'s my cat. He sits in on most of these.']],
  [['yuki', 'That was my kettle. Please ignore the kettle.']],
  [['marcus', 'If I freeze, it\'s my internet, not your answer.']],
  [['dana', 'My cat has questions too, but we\'ll save those for the end.']],
  [['priya', 'I had this one in my own interview. I needed a snack after.']],
  [['yuki', 'Is that snow? Sorry. Carry on.'], ['dana', 'It is snow!']],
  [['marcus', 'I\'m on my third coffee, so you\'re doing the calm part for both of us.']],
  [['priya', 'We\'re good on time.']],
]
const PROBLEM: Bit[] = [
  [['marcus', 'What would the simplest version look like?']],
  [['yuki', 'What\'s the time complexity there?']],
  [['priya', 'What happens with an empty input?']],
  [['marcus', 'Could you walk us through a small example?']],
  [['yuki', 'And how much extra memory does that use?']],
  [['dana', 'What would you test first?']],
  [['priya', 'It\'s fine to start with the slow way.']],
  [['marcus', 'Don\'t worry about perfect syntax yet.']],
  [['yuki', 'Is there anything you\'d want to clarify first?']],
  [['marcus', 'Good variable names. I once shipped one called "thing2".'], ['yuki', 'We still have thing2.']],
  [['dana', 'I\'m from product, so I\'ll just nod warmly at the loops.']],
  [['yuki', 'Off-by-one errors get all of us. Some of us twice.']],
]
const REVIEW: Bit[] = [
  [['yuki', 'Would you block on that, or is it a nit?']],
  [['priya', 'How would you word that to the author?']],
  [['marcus', 'What would you look at first in a change like this?']],
  [['dana', 'What would a customer notice if this went out?']],
  [['yuki', 'What could happen if two people do this at once?']],
  [['marcus', 'Are there any tests you\'d ask for?']],
  [['priya', 'Is there anything here you like?']],
  [['yuki', 'What would you ask the author?']],
  [['marcus', 'I didn\'t write this one. I checked. Twice.']],
  [['dana', 'Is "nit" short for something?'], ['yuki', 'It\'s short for "sorry, but".']],
  [['priya', 'We\'ve all approved something on a Friday.'], ['marcus', 'No comment.']],
]
const QUESTIONS: Bit[] = [
  [['priya', 'Could you give an example from something you\'ve built?']],
  [['yuki', 'When would you not use it?']],
  [['marcus', 'What tends to go wrong with that in practice?']],
  [['dana', 'Could you put that in one sentence for me?']],
  [['yuki', 'What\'s the trade-off there?']],
  [['priya', 'Short answers are fine. We\'ll ask if we want more.']],
  [['marcus', 'How did you first run into that?']],
  [['priya', 'It\'s fine to say "I\'d look that up".']],
  [['yuki', 'I look this one up every time, for what it\'s worth.']],
  [['dana', 'I wrote down "very clear", then my pen ran out.']],
  [['marcus', 'I learned that one in production.'], ['priya', 'We all learned that one in production, Marcus.']],
]
export const TALK: Record<Kind, Bit[]> = { problem: [...PROBLEM, ...ANY], review: [...REVIEW, ...ANY], questions: [...QUESTIONS, ...ANY] }

/** Said when something happens on the shared screen. */
export type Cue = 'pass' | 'fail' | 'ran' | 'noted' | 'answered' | 'finished'
export const CUES: Record<Cue, Bit[]> = {
  pass: [[['marcus', 'All green. Nicely done.'], ['dana', 'Even I could tell that was good.']], [['yuki', 'That works. I like how that came together.']], [['priya', 'Great. How would you make it better with more time?']]],
  fail: [[['priya', 'No stress. What does that result tell you?']], [['yuki', 'Close. Try walking that input through by hand.']], [['marcus', 'Honestly, I\'d worry if it worked first time.']]],
  ran: [[['marcus', 'Good call, trying it early.']], [['yuki', 'Nice, the examples look right.']]],
  noted: [[['yuki', 'Good spot.']], [['priya', 'I like how you put that.']], [['marcus', 'Yep, I\'d have raised that too.']], [['dana', 'Noted. Literally, I noted it.']]],
  answered: [[['priya', 'Thanks, that was clear.']], [['yuki', 'Good. Let\'s keep going.']], [['dana', 'I followed that, which is a great sign.']], [['marcus', 'Nice, solid answer.']]],
  finished: [[['priya', 'That\'s everything from us. Thank you!'], ['dana', 'Really enjoyed that.']]],
}
