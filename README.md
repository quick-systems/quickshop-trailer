# quickshop trailer

The launch ads of [quickshop](https://github.com/quick-systems/quickshop), in
code, made with [Remotion](https://remotion.dev): a main trailer of 50 seconds in
16:9 and 9:16, and a library of sixteen vertical shorts of 14 seconds.

The trailer tells the whole story: a rank goes into the store, Steve buys it for
$9.99, it shows up in game, and the money is in the owner's Stripe account. Every
short shows one feature in three beats: a hook, the feature at work, and why it
matters. Each has a hero, an opening and a camera of its own, and all of them share
one look and one end card. [POSTING.md](POSTING.md) has the order to post them in,
with captions.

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

The music is **not included**. The films are cut to "Loyal" by ODESZA, which
belongs to its owners and is not licensed for redistribution. Render without it:

```bash
npm run render -- --no-music                     # all films, effects only
npm run render -- short-01-flagship --no-music   # one film
npm run render -- --no-music --preview           # half the size, into out/preview
PAGES=2 npm run render -- --no-music             # short of memory: two pages, not three
```

The films land in `out/final/<id>-sfx-only.mp4`, their sound cue lists in
`out/cues`. Every frame in motion is the mean of 8 to 16 pages, each filmed at
several moments of its own, so a film takes minutes, not seconds.

With your own licensed copy at `public/ODESZA - Loyal.mp3` (ignored by git),
leave out `--no-music` to get the full mix as `out/final/<id>.mp4`. Every film gets
one unbroken piece of the song, set in `scripts/beat-map.mjs`. A render stops if a
film has more than one, or if the piece is not as long as the film.

| Film | Length | Format |
|---|---|---|
| `main-16x9`, `main-9x16` | 49.7 s | 16:9, 9:16 |
| `short-01-flagship` to `short-16-thirty-days` | 13.7 s | 9:16 |

## Other commands

```bash
npm run dev      # Remotion Studio. It plays the sound of the last render
npm run lint     # eslint and tsc
npm run prep     # take the styles, themes and pictures from quickshop and quickshop-themes again
npm run stills -- short-01-flagship out/stills "0,90,180"   # single frames
node scripts/motion.mjs out/final/short-01-flagship.mp4    # share of still frames, still runs, empty frames
node scripts/beat-map.mjs                    # cut the song for the films again
node scripts/plates.mjs                      # take the pictures of the themes again
node scripts/outlines.mjs                    # write the letter outlines for solid type again
```

## Layout

```
src/film/brand/    the design system: ground, headline, end card, panels, players, rooms, ways from one picture to the next
src/film/shorts/   one file for each short
src/film/main/     the main trailer, in beats of the song, and the rooms only it has
src/film/gl/       the renderer that adds up moments of light, and the block island
src/film/kit/      timing, easing and motion blur
src/film/parts/    the demo store and its pictures
src/film/core/     the storefront of quickshop, fonts and pictures
src/film/shims/    what the storefront needs outside of the website
scripts/           render, motion blur, sound effects and mix, checks
```

## License

Copyright 2026 [xKotelek](https://kotelek.dev). All rights reserved.

Not an official Minecraft product. Not approved by or associated with Mojang or
Microsoft.
