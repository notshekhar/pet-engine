# pet-engine

Small animals that live on a screen: cats, dogs, a rabbit, a fox and a red
panda. This is the part that is the same wherever they live: their simulated
bodies, what goes on in their heads, and how they are drawn.
[Zoomies](https://github.com/notshekhar/zoomies) and
[oren](https://github.com/notshekhar/oren) are apps around it.

Written in TypeScript for [Bun](https://bun.sh), with no dependencies.

```
bun add github:notshekhar/pet-engine#v0.1.0
```

## Who does what

The engine owns the animals: how they walk, jump, fall and land, their moods
and games, what they are afraid of, how they dance.

The app owns everything around them, and tells the engine:

| the app says | with |
|---|---|
| what there is to stand on, and which of it is home | `new PetLife(room, …)`, `life.enter(room)` |
| who is there, how big, free or in the cage | `life.become({ kinds, size, follows, inCage })` |
| where to run, for pets that follow a point | `life.tell({ kind: "point", x, z })` |
| what the pointer does | `Touch`, or `life.tell({ kind: "grab" \| "move" \| "drop" \| "stroke", … })` |
| what can be heard, and from where | `life.hear({ what, x, y, beat })` |
| that it is busy, needs you, or has news | `life.tell({ kind: "mood", mood })`, `life.tell({ kind: "news", news })` |
| that something should happen now | `life.surpriseThem("tornado")` |

Menus, settings pages and windows are the app's own.

## On a page

```ts
import { PetLife, Stage } from "pet-engine";

const room = {
  width: innerWidth,
  height: innerHeight,
  surfaces: [
    { id: "floor", from: 0, to: innerWidth, top: innerHeight },
    { id: "shelf", from: 200, to: 700, top: 500, isHome: true },
  ],
};
const life = new PetLife(room, { kinds: ["ginger", "corgi"], size: "large", follows: false, inCage: false }, 1);
const stage = new Stage(document.body);

let before = performance.now();
const next = (now: number) => {
  life.advance((now - before) / 1000);
  before = now;
  stage.draw(life, devicePixelRatio, false);
  requestAnimationFrame(next);
};
requestAnimationFrame(next);
```

The canvases need `position: fixed; top: 0; left: 0`. A whole page with mouse
and all is in [example/](example/main.ts): `bun example/index.html`.

The same seed and the same calls give the same life, step for step.

## Over a whole desktop

`pet-engine/desktop/*` is a ready-made home for them in an Electron app, on
macOS and Windows: a see-through window over everything that lets clicks
through, the Dock and the tops of other windows as surfaces, and ears for what
the computer plays (macOS 14.2 and newer).

| file | where |
|---|---|
| `desktopPet`, `desktop`, `ears`, `settings` | the main process |
| `bridge` | the preload |
| `page` | the page in the pets' window: `startPetPage(bridge, { extra })`. With `extra` an app adds something of its own to it |
| `addon` | the app's build: the native sources to compile (`native/`) |

## Working on it

```
bun install
bun run test
```

| folder | what |
|---|---|
| `src/engine` | bodies, behaviour, surprises, the cage. Knows no page and no app |
| `src/draw` | what they look like |
| `src/life` | all of them in one room, in the page's points |
| `src/page` | canvases and the pointer |
| `src/hearing` | from loudness and labels to what a pet would hear |
| `src/desktop` | the Electron part |

To try a change in an app before it is published, run `bun link` here and
`bun link pet-engine` there.
