# Nightprints

A puzzle for the browser, played on the map of a small town at night. Turn the green walls, send two shopkeepers out, and print the way they walk. Tomorrow they take it.

**Play it here: https://replay121678.github.io/nightprints/**

Made for Tripothon S1.5, "Chapter Zero", in December 2026.

![The fourth evening, printed. A blue walk and a red walk leave two shops and become one plum walk that passes a bench under a parasol.](cover.png)

## How it plays

A road that comes to a wall turns there, and it can turn on either side. Green walls swing when you press them, and grey ones stay. On the first evening one walker has to reach the well. From the second evening on, two walks share one sheet, on the seventh a child joins them, and every customer has a wish about them: stay apart, cross at two heights, meet once at the bench.

There are eight evenings, and then a ninth sheet with no order on it. You can play with a mouse, a finger or a keyboard, in English or Korean.

## Run it yourself

There is nothing to build. Browsers do not load modules straight from a folder, so the page has to come from a web server, and any will do:

```
python3 -m http.server
```

Then open `http://localhost:8000`. The tests need Node.js: `node --test src/puzzle/walks.test.mjs`, and the same for every other file that ends in `.test.mjs`.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/town/map.js` | The town, one map for all evenings |
| `src/town/days.js` | The eight evenings: which walls turn, and who wants to go where |
| `src/puzzle/orders.js` | What the customers say and wish |
| `src/puzzle/lanes.js` | Which way a walk goes, and whether the wish is kept |
| `src/night-town/` | The town you see: the paper, the roads, the walls and the buttons |
| `src/audio/night-*.js` | Every sound, worked out in the browser. There are no audio files. |
| `assets/glb/` | The wall, the bridge and the boat, made with Tripo |

## Made with

- **3D models and their reference pictures:** Tripo
- **Code:** written with AI models: GPT-6.3 Astra in Codex, Gemini 4 Neon and Claude Opus 5.6
- **Library:** Three.js 0.188.0, MIT License (`vendor/three/LICENSE`)
- **Typefaces:** IM Fell Great Primer and Song Myung, SIL Open Font License (`fonts/`)
