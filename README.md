# quickshop trailer

The launch ads of [quickshop](https://github.com/quick-systems/quickshop), in
code. Five films made with [Remotion](https://remotion.dev): a 40 second main ad
in 16:9 and 9:16, a 20 second flagship and three vertical shorts of 15 seconds.

They all tell one story: Steve buys the MVP rank for $9.99, it shows up in game,
and the money is in the owner's Stripe account.

The store, the dashboard and the checkout in the films are the real quickshop
components, imported from the product repository and driven frame by frame.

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
```

The films land in `out/launch/<id>-sfx-only.mp4`, their sound cue lists in
`out/cues`. Every frame is the mean of up to 64 real moments, so a film takes
minutes, not seconds.

With your own licensed copy at `public/ODESZA - Loyal.mp3` (ignored by git),
leave out `--no-music` to get the full mix as `out/launch/<id>.mp4`.

| Film | Length | Format |
|---|---|---|
| `main-16x9`, `main-9x16` | 40 s | 16:9, 9:16 |
| `short-01-flagship` | 20 s | 9:16 |
| `short-02-by-hand`, `short-03-switch`, `short-04-free` | 15 s | 9:16 |

## Other commands

```bash
npm run dev      # Remotion Studio. It plays the sound of the last render
npm run lint     # eslint and tsc
npm run prep     # take the styles, themes and pictures from quickshop and quickshop-themes again
npm run stills -- short-01-flagship out/stills "0,90,180"   # single frames
```

## Layout

```
src/film/films/    one shot list per film, in beats of the song
src/film/shots/    the scenes, shared by all films
src/film/kit/      camera, stage, type, joins and timing
src/film/parts/    the product components placed in 3D
src/film/island/   the block island and its player
scripts/           render, motion blur, sound effects and mix, checks
archive/           the shot lists and scenes of earlier cuts
```

## License

Copyright 2026 [xKotelek](https://kotelek.dev). All rights reserved.

Not an official Minecraft product. Not approved by or associated with Mojang or
Microsoft.
