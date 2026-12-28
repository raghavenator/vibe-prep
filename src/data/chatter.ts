// What the interviewers say. Mostly ordinary, now and then a little funny, never mean.
export type Who = 'priya' | 'marcus' | 'yuki' | 'dana' | 'omar' | 'grace' | 'leo' | 'amara'
export type Kind = 'problem' | 'review' | 'questions'
/** One moment: a line, or a short exchange. A number is anyone on the call; a name is a line only that person says. */
export type Bit = [Who | number, string][]

export const HELLO: Bit[] = [
  [[0, 'Hi! Thanks for making the time today.'], [1, 'Hey, good to meet you.'], [0, 'We can see your screen. Start whenever you\'re ready.']],
  [[0, 'Hello! Can you hear us all right?'], [1, 'Hi there. No rush at all today.'], [0, 'Great, your screen\'s up. Take it away.']],
  [[0, 'Hey! Glad we could find a time.'], [1, 'Hi! Grab some water if you need it.'], [2, 'Lovely. The floor is yours.']],
]

const ANY: Bit[] = [
  [['omar', 'That clanking is my radiator. It agrees with you.']],
  [['omar', 'I put your idea on a sticky note. It\'s a good sticky note.']],
  [['grace', 'If I look comfortable, it\'s the fire. I\'m still listening.']],
  [['grace', 'I like how calmly you\'re going about this.']],
  [['leo', 'The guitar is just decoration. My neighbours asked nicely.']],
  [['leo', 'I was in your seat last spring. You\'re doing fine.']],
  [['amara', 'My fish are watching too. They\'re a kind audience.']],
  [['amara', 'Sorry, I was nodding with my camera frozen. Picture a nod.']],
  [[0, 'Take your time. Thinking quietly is fine too.']],
  [[0, 'Feel free to think out loud.']],
  [[0, 'If I look down, I\'m just taking notes. Good ones.']],
  [[0, 'You can ask us questions at any point.']],
  [[0, 'There\'s no trick here, by the way.']],
  [[0, 'Mm-hm.']],
  [[0, 'That makes sense so far.']],
  [[0, 'Could you say a bit more about that?']],
  [[0, 'Carry on, I\'m following.']],
  [[0, 'What made you go that way?']],
  [[0, 'How would you explain this to a new teammate?']],
  [[0, '...'], [1, '{0}, you\'re on mute.'], [0, 'Sorry! I said "nice". It was worth the wait.']],
  [['dana', 'Sorry, that\'s my cat. He sits in on most of these.']],
  [['yuki', 'That was my kettle. Please ignore the kettle.']],
  [[0, 'If I freeze, it\'s my internet, not your answer.']],
  [['dana', 'My cat has questions too, but we\'ll save those for the end.']],
  [['priya', 'I had this one in my own interview. I needed a snack after.']],
  [[0, 'Marcus, is that snow behind you?'], ['marcus', 'It is! Sorry. Carry on.']],
  [['marcus', 'I\'m on my third coffee, so you\'re doing the calm part for both of us.']],
  [[0, 'We\'re good on time.']],
]
const PROBLEM: Bit[] = [
  [['amara', 'I test things for a living, so I\'m already wondering about the empty list.']],
  [['omar', 'Would a little drawing help? I draw boxes and arrows for everything.']],
  [['leo', 'I\'d have reached for a hash map. I always reach for a hash map.']],
  [['grace', 'I haven\'t written a loop in years, and I\'m enjoying yours.']],
  [[0, 'What would the simplest version look like?']],
  [[0, 'What\'s the time complexity there?']],
  [[0, 'What happens with an empty input?']],
  [[0, 'Could you walk us through a small example?']],
  [[0, 'And how much extra memory does that use?']],
  [[0, 'What would you test first?']],
  [[0, 'It\'s fine to start with the slow way.']],
  [[0, 'Don\'t worry about perfect syntax yet.']],
  [[0, 'Is there anything you\'d want to clarify first?']],
  [[0, 'Good variable names. I once shipped one called "thing2".'], [1, 'We still have thing2.']],
  [['dana', 'I\'m from product, so I\'ll just nod warmly at the loops.']],
  [[0, 'Off-by-one errors get all of us. Some of us twice.']],
]
const REVIEW: Bit[] = [
  [['amara', 'How would you try to break this one?']],
  [['omar', 'Does this change belong here, or somewhere else?']],
  [['leo', 'I\'d be happy to get a review this calm.']],
  [['grace', 'What would you want fixed before this goes out?']],
  [[0, 'Would you block on that, or is it a nit?']],
  [[0, 'How would you word that to the author?']],
  [[0, 'What would you look at first in a change like this?']],
  [[0, 'What would a customer notice if this went out?']],
  [[0, 'What could happen if two people do this at once?']],
  [[0, 'Are there any tests you\'d ask for?']],
  [[0, 'Is there anything here you like?']],
  [[0, 'What would you ask the author?']],
  [[0, 'I didn\'t write this one. I checked. Twice.']],
  [[0, 'Is "nit" short for something?'], [1, 'It\'s short for "sorry, but".']],
  [[0, 'We\'ve all approved something on a Friday.'], [1, 'No comment.']],
]
const QUESTIONS: Bit[] = [
  [['amara', 'How would you check that it really works that way?']],
  [['omar', 'How would that hold up with a lot more users?']],
  [['leo', 'I\'m writing that one down for myself.']],
  [['grace', 'How would you explain that to someone like me?']],
  [[0, 'Could you give an example from something you\'ve built?']],
  [[0, 'When would you not use it?']],
  [[0, 'What tends to go wrong with that in practice?']],
  [[0, 'Could you put that in one sentence for me?']],
  [[0, 'What\'s the trade-off there?']],
  [[0, 'Short answers are fine. We\'ll ask if we want more.']],
  [[0, 'How did you first run into that?']],
  [[0, 'It\'s fine to say "I\'d look that up".']],
  [[0, 'I look this one up every time, for what it\'s worth.']],
  [[0, 'I wrote down "very clear", then my pen ran out.']],
  [[0, 'I learned that one in production.'], [1, 'We all learned that one in production, {0}.']],
]
export const TALK: Record<Kind, Bit[]> = { problem: [...PROBLEM, ...ANY], review: [...REVIEW, ...ANY], questions: [...QUESTIONS, ...ANY] }

/** Said when something happens on the shared screen. */
export type Cue = 'pass' | 'fail' | 'ran' | 'noted' | 'answered' | 'finished'
export const CUES: Record<Cue, Bit[]> = {
  pass: [[[0, 'All green. Nicely done.'], [1, 'Even I could tell that was good.']], [[0, 'That works. I like how that came together.']], [[0, 'Great. How would you make it better with more time?']]],
  fail: [[[0, 'No stress. What does that result tell you?']], [[0, 'Close. Try walking that input through by hand.']], [[0, 'Honestly, I\'d worry if it worked first time.']]],
  ran: [[[0, 'Good call, trying it early.']], [[0, 'Nice, the examples look right.']]],
  noted: [[[0, 'Good spot.']], [[0, 'I like how you put that.']], [[0, 'Yep, I\'d have raised that too.']], [[0, 'Noted. Literally, I noted it.']]],
  answered: [[[0, 'Thanks, that was clear.']], [[0, 'Good. Let\'s keep going.']], [[0, 'I followed that, which is a great sign.']], [[0, 'Nice, solid answer.']]],
  finished: [[[0, 'That\'s everything from us. Thank you!'], [1, 'Really enjoyed that.']]],
}
