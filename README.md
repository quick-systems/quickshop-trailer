# quickshop trailer

The launch ads of [quickshop](https://github.com/quick-systems/quickshop), in
code, made with [Remotion](https://remotion.dev): a trailer of 78 seconds in 16:9 and
9:16, and sixteen vertical shorts of 19 to 24 seconds.

quickshop is a web store for Minecraft servers, and "Web store for your Minecraft server"
stands under the name on every frame before the end card. Each short starts with ranks
sold on the viewer's own server, answers one question with one big moment, gives one reason to act and ends on a button that grows
out of the last thing in the picture. The trailer follows one purchase from the store to
the game and then shows the money, the setup, the themes, a restart, a network and the
plans. [POSTING.md](POSTING.md) has the order to post them in, with captions.

## How a film works

A film is one file: what it says, what happens on which beat, and one function that puts
every object in its place at a beat. All of them run on 140 beats a minute.

- The story waits for the viewer. A hit keeps its speed, and the pause after it stretches
  until the headline is read and the narrator has finished the line. `src/film/kit/clock.ts`
  does this, and keeps every hit on the beat of the music.
- Something really changes at least every 3.2 seconds: a hit, a landing, a number, a new
  place. Camera moves and particles do not count. `npm run pace` checks it.
- A headline has six words or fewer and stands for 1 s and 0.3 s more for each word, and
  never longer than 6 s. A fee or a condition stands for at least 2.5 s.
  `npm run read` checks it, and the size of the type on every card.
- Wherever a film says Free or $0, the fee is on the screen: 5% per sale and Stripe's fees.

The picture is a [three.js](https://threejs.org) scene. Every frame is the mean of up to
36 pictures taken while the shutter is open, each from another point of the lens, which
gives motion blur, depth of field and smooth edges in one go. Words are drawn on top
and never blur.

Milo, Ava, Rook and Juno, the blocks, the gem and the pictures of the products are drawn
here. Nothing is taken from the game. The 23 storefronts in short 09 are the real
quickshop component, imported from the product repository; the cards and forms of the other
films are drawn after the dashboard and the checkout.

## Requirements

- Node.js 22 or newer
- ffmpeg on the PATH
- quickshop checked out in the folder next to this one, with its packages
  installed. Its components, icons and fonts come from there.

```bash
git clone https://github.com/quick-systems/quickshop.git
git clone https://github.com/quick-systems/quickshop-trailer.git
(cd quickshop && git checkout 3f7d5e8 && npm ci --ignore-scripts)
cd quickshop-trailer
npm ci
```

The films were shot against quickshop at `3f7d5e8`. A newer quickshop renders
too, but its dashboard may look different from the released films.

## Render

The music is **not included**. The films play two tracks from
[Mixkit](https://mixkit.co/free-stock-music/), free for social media and online ads,
but not for redistribution on their own. Render without them:

```bash
npm run render -- --no-music                     # all films, effects only
npm run render -- short-01-flagship --no-music   # one film
PAGES=1 npm run render -- --no-music             # short of memory: one page
```

The films land in `out/final/<id>-sfx-only.mp4`, their sound cue lists in
`out/cues`. A short takes two to four minutes.

For the full mix, as `out/final/<id>.mp4`, download the two tracks, save them under
these names (ignored by git) and leave out `--no-music`:

| Track | Author | Save as |
|---|---|---|
| [Snapshots](https://mixkit.co/free-stock-music/snapshots-90/) | Ahjay Stelino | `public/music/snapshots.mp3` |
| [Manuela](https://mixkit.co/free-stock-music/manuela-626/) | Eugenio Mininni | `public/music/manuela.mp3` |

Their license is the [Mixkit Stock Music Free License](https://mixkit.co/license/#musicFree).
Every film gets one unbroken piece, and its drop lands on the big moment.
`scripts/music.mjs` says which film plays what.

The recordings of the narrator are not included either. The lines are in
`src/film/narration.json`, and `src/film/generated/narration.json` keeps how long each one
takes, so the picture has the same timing without them. To add a voice, save one mp3 for
each line as `public/voice/<film>-<line>.mp3`, counted from 1 (both trailers share `main`),
run `node scripts/narration.mjs` and render again. `--no-voice` leaves the narrator out.

| Film | Length | Format |
|---|---|---|
| `main-16x9`, `main-9x16` | 78.0 s | 16:9, 9:16 |
| `short-01-flagship` to `short-16-thirty-days` | 19.3 to 24.0 s | 9:16 |

## Other commands

```bash
npm run dev      # Remotion Studio. It plays the sound of the last render
npm run lint     # eslint and tsc
npm run prep     # take the styles, themes and pictures from quickshop and quickshop-themes again
npm run read -- short-01-flagship     # every text with its words, the time it needs and the time it has, and the size of the type
npm run pace -- short-01-flagship     # length, gaps between events, calm frames, flashes, and a still before and after each event in out/pace
npm run sheet -- out/sheet.jpg out/final/short-01-flagship.mp4   # two frames a second with their times
npm run stills -- short-01-flagship out/stills "0,90,180"   # single frames
npm run captions -- main-16x9         # what the narrator says, as out/final/main-16x9.srt
npm run thumbnail                     # the YouTube picture of the trailer, out/final/main-16x9-thumbnail.jpg
node scripts/plates.mjs               # take the pictures of the themes again
node scripts/outlines.mjs             # write the letter outlines for solid type again
```

## Layout

```
src/film/shorts/   one file for each short
src/film/main/     the trailer: shots of the shorts on the beats of one purchase, and the plans
src/film/kit/      timing, easing, headlines, the end card, the reel that joins shots, motion blur
src/film/gl/       the renderer, the blocks, the players, solid type and cards
src/film/parts/    pieces of the store, and things that several films need
src/film/core/     the storefront of quickshop, fonts and pictures
src/film/shims/    what the storefront needs outside of the website
scripts/           render, music, sound effects and mix, checks
```

## License

Copyright 2026 [xKotelek](https://kotelek.dev). All rights reserved.

Not an official Minecraft product. Not approved by or associated with Mojang or
Microsoft.
