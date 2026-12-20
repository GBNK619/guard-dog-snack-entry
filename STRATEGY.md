# Strategy

## Concept

The joke is told entirely by staging, with no text, letters, numbers, or
labels anywhere in the image. A big dopey golden guard dog sits proudly in
the middle of a warm night kitchen, wearing a too-small tilted guard cap, a
red collar, and a plain gold badge disc with no lettering. His eyes are
happy closed arcs and his tongue lolls out: he is delighted with his work.

## Staging

- The dog is the anchor: large, centered, clear silhouette against a warm
  pool of light, so the scene reads instantly at thumbnail size.
- One foreleg stretches left to hold the fridge door open, cool light
  spilling out over plain unlabelled food shapes.
- The other foreleg is raised high, giving a boost to a tiny raccoon
  standing on the dog's head.
- The raccoon holds a cookie aloft in triumph with one paw and reaches
  deep into the glass snack jar on the counter with the other; a glass
  front layer is drawn over the paw so it reads as inside the jar. Its
  striped tail curls behind it and its grin is aimed at the jar.
- The jar lid leans against the jar, cookies and crumbs scatter across the
  floor, a striped snack bag has spilled in the foreground, and a paw-print
  trail crosses the floorboards from fridge to counter.
- Background stays uncluttered: a window with a crescent moon and curtains,
  hanging pans, a plain wall clock with dots instead of numerals, teal
  cabinets, a tiled backsplash, and a sink.

## Technique

- Single dependency-free `main.ts`, Node only. The scene is painted into a
  1024x1024 RGBA pixel buffer with hand-written helpers: rectangles,
  rotated ellipses and circles, triangles, polygons, thick round-capped
  lines, arc strokes, and rounded rectangles via signed distance.
- Soft shading comes from translucent overlay ellipses; outlines are drawn
  as expanded shapes or wider under-strokes in a warm brown ink.
- Deterministic: crumbs, stars, and cookie chips come from a seeded
  pseudo-random generator, so every run produces the identical image.
- The PNG is encoded from scratch with a CRC32 table and `node:zlib`
  `deflateSync`, then written to
  `(process.env.MAKEFUN_OUTPUT_DIR || "/output") + "/entry.png"`. A
  validation check rejects output over 1 MiB or at the wrong size.
