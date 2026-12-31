# Vibe Prep

A cozy, dark place for daily interview practice, on a computer or a phone.

**[Open it](https://raghavenator.github.io/vibe-prep/)**

- **24 problems** with tests, hints, worked solutions and step-by-step pictures.
- **.NET street**: 99 interview answers in nine topics, each with a hands-on picture, cards read aloud, a hands-free listening mode, and five games that race you against your own best run. The text is in `src/data/net.json` and the quiz material in `src/data/netplay.ts`.
- **A natural voice** for the .NET questions and short answers, recorded ahead of time with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0). After changing that text, run `scripts/voice.mjs`; its first lines say how.
- **Interview mode** on problems, code reviews and daily .NET questions: the page becomes a shared screen on a video call with four friendly interviewers, a different four of eight each time. Their lines are in `src/data/chatter.ts`.
- **Time trials**: switch them on from Problems and every problem starts behind a clock. Your times, bests and graphs are at `#/times`; the sums are in `src/lib/trials.ts`.
- **Python 3, Python 2 and C#** run inside the browser (Pyodide, PyPy.js 2.7, and Roslyn on .NET WebAssembly). Python 2 can only recurse a few hundred calls deep, so its largest tests are shallower. There is no server.
- **Talk code.** Say "for i in range length of nums, new line" and it lands indented. The rules are in `src/lib/dictation.ts`.
- **Daily set from Muse.** Paste the whole message; the problems, code review and .NET questions sort themselves out. When you're done, copy your answers back as one message.
- **A village** where every finished piece of work lights a window. Solved problems come back after 2, 5, 12 and 30 days. It dresses up for New Year week, and hosts the Go Hard January games all January.

Your work is saved in your browser only. Progress has a backup that combines two devices.

## Run it

Needs Node 22+ and the .NET 10 SDK (the first run builds the C# runner).

```
npm install
npm run dev
npm test
```

## Where things are

| | |
|---|---|
| `src/data/problems.ts` | Problems, tests, hints, solutions. Add one here and it shows up everywhere. |
| `src/viz/scenes.ts` | The pictures: one function per problem that returns frames. |
| `src/lib/muse.ts` | Reads Muse's message. A real example is in `tests/muse.sample.txt`. |
| `src/lib/dictation.ts` | Spoken phrases to code. |
| `src/workers/`, `csharp-runner/` | The two language runtimes. |

Pushing to `main` runs the tests (every worked solution, in both languages) and deploys to GitHub Pages.
