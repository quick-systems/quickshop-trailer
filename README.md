# quickshop trailer

The launch ads of [quickshop](https://github.com/quick-systems/quickshop), in
code, made with [Remotion](https://remotion.dev): a main trailer of 69 seconds in
16:9 and 9:16, and a library of sixteen vertical shorts of 22 to 39 seconds.

quickshop is a web store for Minecraft servers, and every film says so in its first
second. The trailer follows one purchase: the store, the four steps that open it,
Steve who buys MVP for $9.99, the rank in the game, and the $9.49 that goes to the
owner's Stripe account before Stripe's own fee. Every short has the same order: a
hook over the real store, one feature from cause to result, and the end card with
the price and the address. Two of them also show how to connect the server and
Stripe. Every short wears a free theme of its own from the first frame to the last.
[POSTING.md](POSTING.md) has the order to post them in, with captions.

The films are made to be understood without sound, the first time. Every text stands
still for at least a second and 0.3 s for each word on the screen, the end card of a
short for six seconds, and `npm run read` checks it.

The storefront in the films is the real quickshop component, imported from the
product repository and driven frame by frame; the forms and cards around it are
drawn after the dashboard and the checkout. Every page lies on a body in a dark
room made with [three.js](https://threejs.org), filmed by a camera with real depth
of field and motion blur.

## Requirements

- Node.js 22 or newer
- ffmpeg on the PATH
- quickshop checked out in the folder next to this one, with its packages
  installed. Its components, icons and fonts come from there.

```bash
git clone https://github.com/quick-systems/quickshop.git
git clone https://github.com/quick-systems/quickshop-trailer.git
(cd quickshop && git checkout 6a9535b && npm ci --ignore-scripts)
cd quickshop-trailer
npm ci
```

The films were shot against quickshop at `6a9535b`. A newer quickshop renders
too, but its dashboard may look different from the released films.

## Render

The music is **not included**. The films play two tracks from
[Mixkit](https://mixkit.co/free-stock-music/), free for social media and online ads,
but not for redistribution on their own. Render without them:

```bash
npm run render -- --no-music                     # all films, effects only
npm run render -- short-01-flagship --no-music   # one film
npm run render -- --no-music --preview           # half the size, into out/preview
PAGES=2 npm run render -- --no-music             # short of memory: two pages, not three
```

The films land in `out/final/<id>-sfx-only.mp4`, their sound cue lists in
`out/cues`. Every frame in motion is the mean of 8 to 16 pages, each filmed at
several moments of its own, so a film takes minutes, not seconds.

For the full mix, as `out/final/<id>.mp4`, download the two tracks, save them under
these names (ignored by git) and leave out `--no-music`:

| Track | Author | Save as |
|---|---|---|
| [Snapshots](https://mixkit.co/free-stock-music/snapshots-90/) | Ahjay Stelino | `public/music/snapshots.mp3` |
| [Manuela](https://mixkit.co/free-stock-music/manuela-626/) | Eugenio Mininni | `public/music/manuela.mp3` |

Their license is the [Mixkit Stock Music Free License](https://mixkit.co/license/#musicFree).
Every film gets one unbroken piece, and its drop falls on the change to the second
scene. `scripts/music.mjs` says which film plays what.

| Film | Length | Format |
|---|---|---|
| `main-16x9`, `main-9x16` | 68.6 s | 16:9, 9:16 |
| `short-01-flagship` to `short-16-thirty-days` | 22.3 to 39.4 s | 9:16 |

## Other commands

```bash
npm run dev      # Remotion Studio. It plays the sound of the last render
npm run lint     # eslint and tsc
npm run prep     # take the styles, themes and pictures from quickshop and quickshop-themes again
npm run read -- short-01-flagship     # every text with its words, the time it needs and the time it has
npm run sheet -- short-01-flagship out/sheets/01   # two frames a second on contact sheets
npm run stills -- short-01-flagship out/stills "0,90,180"   # single frames
node scripts/motion.mjs out/final/short-01-flagship.mp4    # share of still frames, still runs, empty frames
node scripts/plates.mjs                      # take the pictures of the themes again
node scripts/outlines.mjs                    # write the letter outlines for solid type again
```

## Layout

```
src/film/brand/    the design system: headline, end card, the stage that plays a scene, the store, the receipt, the setup, ways from one picture to the next
src/film/shorts/   one file for each short
src/film/main/     the main trailer: scenes of the shorts in the order of one purchase
src/film/gl/       the renderer that adds up moments of light
src/film/kit/      timing, easing and motion blur
src/film/parts/    the demo store and its pictures
src/film/core/     the storefront of quickshop, fonts and pictures
src/film/shims/    what the storefront needs outside of the website
scripts/           render, motion blur, music, sound effects and mix, checks
```

## License

Copyright 2026 [xKotelek](https://kotelek.dev). All rights reserved.

Not an official Minecraft product. Not approved by or associated with Mojang or
Microsoft.
