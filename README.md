# quickshop trailer

The launch ads of [quickshop](https://github.com/quick-systems/quickshop), in
code. Five films made with [Remotion](https://remotion.dev): a one minute main ad
in 16:9 and 9:16, a 20 second flagship and three vertical shorts of 15 seconds.

They all tell one story: Steve buys the MVP rank for $9.99, it shows up in game,
and the money is in the owner's Stripe account.

The store, the dashboard and the checkout in the films are the real quickshop
components, imported from the product repository and driven frame by frame.
They stand in one 3D room with a block island, a diamond, a wall of themes and a
glass price made with [three.js](https://threejs.org), all seen by one camera
with real depth of field and motion blur.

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
PAGES=2 npm run render -- --no-music             # short of memory: two pages, not three
```

The films land in `out/launch/<id>-sfx-only.mp4`, their sound cue lists in
`out/cues`. Every frame is the mean of up to 48 real moments, so a film takes
minutes, not seconds.

With your own licensed copy at `public/ODESZA - Loyal.mp3` (ignored by git),
leave out `--no-music` to get the full mix as `out/launch/<id>.mp4`.

| Film | Length | Format |
|---|---|---|
| `main-16x9`, `main-9x16` | 60 s | 16:9, 9:16 |
| `short-01-flagship` | 20 s | 9:16 |
| `short-02-by-hand`, `short-03-switch`, `short-04-free` | 15 s | 9:16 |

## Other commands

```bash
npm run dev      # Remotion Studio. It plays the sound of the last render
npm run lint     # eslint and tsc
npm run prep     # take the styles, themes and pictures from quickshop and quickshop-themes again
npm run stills -- short-01-flagship out/stills "0,90,180"   # single frames
node scripts/check.mjs short-01-flagship     # headlines covered, objects cut by the frame
node scripts/plates.mjs                      # take the pictures of the theme wall again
```

## Layout

```
src/film/films/    one scene list per film, in beats of the song
src/film/scenes/   the scenes, shared by all films
src/film/kit/      the room, its camera, surfaces, type and timing
src/film/gl/       the 3D objects and the renderer that adds up moments of light
src/film/parts/    the product components the scenes show
src/film/island/   the plan of the block island
scripts/           render, motion blur, sound effects and mix, checks
```

## License

Copyright 2026 [xKotelek](https://kotelek.dev). All rights reserved.

Not an official Minecraft product. Not approved by or associated with Mojang or
Microsoft.
