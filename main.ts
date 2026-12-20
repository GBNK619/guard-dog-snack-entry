// guard-dog-snack-entry — a wordless procedural illustration.
// A very proud guard dog helps a tiny raccoon raid the snack jar.
// Node-only, deterministic, no dependencies, no text anywhere in the image.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
void here;

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 4);

type Col = readonly [number, number, number];
type Pt = readonly [number, number];

const INK: Col = [74, 44, 32]; // warm brown outline
const WALL_TOP: Col = [250, 214, 160];
const WALL_BOT: Col = [238, 183, 124];
const FLOOR: Col = [166, 106, 66];
const FLOOR_D: Col = [140, 86, 52];
const WOOD: Col = [184, 120, 72];
const WOOD_D: Col = [146, 90, 52];
const TEAL: Col = [74, 128, 122];
const TEAL_D: Col = [52, 98, 94];
const TEAL_L: Col = [126, 176, 166];
const CREAM: Col = [255, 243, 219];
const NIGHT: Col = [38, 52, 96];
const NIGHT_D: Col = [26, 36, 72];
const MOON: Col = [252, 236, 178];
const RUST: Col = [196, 92, 62];
const RED: Col = [192, 64, 58];
const GOLD: Col = [238, 186, 74];
const GOLD_D: Col = [198, 142, 40];
const NAVY: Col = [46, 64, 110];
const NAVY_D: Col = [32, 46, 84];
const DOG: Col = [232, 168, 92];
const DOG_D: Col = [198, 130, 66];
const DOG_L: Col = [248, 205, 142];
const MUZZLE: Col = [255, 236, 200];
const PINK: Col = [244, 138, 150];
const PINK_D: Col = [222, 104, 122];
const COOKIE: Col = [216, 154, 92];
const COOKIE_D: Col = [178, 116, 62];
const CHOC: Col = [96, 58, 38];
const GREY: Col = [138, 146, 158];
const GREY_D: Col = [92, 100, 114];
const GREY_L: Col = [206, 212, 220];
const GLASS: Col = [196, 228, 232];
const WHITE: Col = [255, 252, 246];
const BLACK: Col = [42, 32, 30];

function mix(a: Col, b: Col, t: number): Col {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function blend(x: number, y: number, c: Col, a = 1): void {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 4;
  const t = a >= 1 ? 1 : a;
  px[i] = Math.round(px[i] * (1 - t) + c[0] * t);
  px[i + 1] = Math.round(px[i + 1] * (1 - t) + c[1] * t);
  px[i + 2] = Math.round(px[i + 2] * (1 - t) + c[2] * t);
  px[i + 3] = 255;
}

function rect(x: number, y: number, w: number, h: number, c: Col, a = 1): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W - 1, Math.ceil(x + w));
  const y1 = Math.min(H - 1, Math.ceil(y + h));
  for (let yy = y0; yy <= y1; yy++)
    for (let xx = x0; xx <= x1; xx++) blend(xx, yy, c, a);
}

function ellipse(
  cx: number, cy: number, rx: number, ry: number, c: Col,
  a = 1, rot = 0, outline?: Col,
): void {
  if (outline) ellipse(cx, cy, rx + 5, ry + 5, outline, a, rot);
  const R = Math.max(rx, ry) + 2;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  for (let y = Math.floor(cy - R); y <= cy + R; y++) {
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if ((u / rx) * (u / rx) + (v / ry) * (v / ry) <= 1) blend(x, y, c, a);
    }
  }
}

function circle(cx: number, cy: number, r: number, c: Col, a = 1, outline?: Col): void {
  ellipse(cx, cy, r, r, c, a, 0, outline);
}

// Rounded rectangle via signed distance to the box.
function rrect(
  x: number, y: number, w: number, h: number, r: number, c: Col,
  a = 1, outline?: Col,
): void {
  if (outline) rrect(x - 5, y - 5, w + 10, h + 10, r + 5, outline, a);
  const cx = x + w / 2;
  const cy = y + h / 2;
  for (let yy = Math.floor(y); yy <= y + h; yy++) {
    for (let xx = Math.floor(x); xx <= x + w; xx++) {
      const qx = Math.abs(xx - cx) - (w / 2 - r);
      const qy = Math.abs(yy - cy) - (h / 2 - r);
      const d =
        Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
        Math.min(Math.max(qx, qy), 0) - r;
      if (d <= 0) blend(xx, yy, c, a);
    }
  }
}

function tri(
  x1: number, y1: number, x2: number, y2: number,
  x3: number, y3: number, c: Col, a = 1,
): void {
  const minX = Math.floor(Math.min(x1, x2, x3));
  const maxX = Math.ceil(Math.max(x1, x2, x3));
  const minY = Math.floor(Math.min(y1, y2, y3));
  const maxY = Math.ceil(Math.max(y1, y2, y3));
  const sign = (ax: number, ay: number, bx: number, by: number, qx: number, qy: number) =>
    (qx - bx) * (ay - by) - (ax - bx) * (qy - by);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d1 = sign(x1, y1, x2, y2, x, y);
      const d2 = sign(x2, y2, x3, y3, x, y);
      const d3 = sign(x3, y3, x1, y1, x, y);
      const neg = d1 < 0 || d2 < 0 || d3 < 0;
      const pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(neg && pos)) blend(x, y, c, a);
    }
  }
}

function poly(pts: readonly Pt[], c: Col, a = 1, outline?: Col): void {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  for (let y = Math.floor(minY); y <= maxY; y++) {
    for (let x = Math.floor(minX); x <= maxX; x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (
          yi > y !== yj > y &&
          x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
        ) inside = !inside;
      }
      if (inside) blend(x, y, c, a);
    }
  }
  if (outline) {
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      lineRaw(x1, y1, x2, y2, 7, outline, a);
    }
  }
}

function lineRaw(
  x1: number, y1: number, x2: number, y2: number,
  width: number, c: Col, a = 1,
): void {
  const r = width / 2;
  const minX = Math.floor(Math.min(x1, x2) - r - 1);
  const maxX = Math.ceil(Math.max(x1, x2) + r + 1);
  const minY = Math.floor(Math.min(y1, y2) - r - 1);
  const maxY = Math.ceil(Math.max(y1, y2) + r + 1);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      let t = ((x - x1) * dx + (y - y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const qx = x1 + t * dx;
      const qy = y1 + t * dy;
      if (Math.hypot(x - qx, y - qy) <= r) blend(x, y, c, a);
    }
  }
}

// Thick round-capped line, optionally with a darker under-stroke outline.
function line(
  x1: number, y1: number, x2: number, y2: number,
  width: number, c: Col, a = 1, outline?: Col,
): void {
  if (outline) lineRaw(x1, y1, x2, y2, width + 10, outline, a);
  lineRaw(x1, y1, x2, y2, width, c, a);
}

// Curved stroke through points (quadratic-ish via sampled segments).
function curve(pts: readonly Pt[], width: number, c: Col, a = 1, outline?: Col): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], width, c, a, outline);
  }
}

// Arc stroke; angles in radians, 0 = east, growing clockwise (screen y down).
function arc(
  cx: number, cy: number, r: number, start: number, end: number,
  width: number, c: Col, a = 1,
): void {
  const R = r + width;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) {
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      if (Math.abs(Math.hypot(x - cx, y - cy) - r) > width / 2) continue;
      let ang = Math.atan2(y - cy, x - cx);
      while (ang < start) ang += Math.PI * 2;
      if (ang <= end) blend(x, y, c, a);
    }
  }
}

function ellipseStroke(
  cx: number, cy: number, rx: number, ry: number,
  width: number, c: Col, a = 1,
): void {
  const R = Math.max(rx, ry) + width;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) {
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const q = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (Math.abs(q - 1) * Math.min(rx, ry) <= width / 2) blend(x, y, c, a);
    }
  }
}

// Deterministic pseudo-random stream for crumbs, stars and chips.
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const CHIPS: readonly Pt[] = [
  [-0.45, -0.3], [0.1, -0.55], [0.5, -0.15], [-0.15, 0.05],
  [0.35, 0.4], [-0.5, 0.45], [0.05, 0.62], [0.62, 0.55],
];

function cookie(cx: number, cy: number, r: number, seed = 7): void {
  circle(cx, cy, r, COOKIE, 1, COOKIE_D);
  ellipse(cx - r * 0.25, cy - r * 0.3, r * 0.55, r * 0.4, mix(COOKIE, CREAM, 0.35), 0.55);
  const rand = rng(seed * 7919 + Math.round(cx));
  for (const [ox, oy] of CHIPS) {
    const jx = (rand() - 0.5) * r * 0.25;
    const jy = (rand() - 0.5) * r * 0.25;
    circle(cx + ox * r + jx, cy + oy * r + jy, Math.max(3, r * 0.13), CHOC);
  }
}

function pawPrint(cx: number, cy: number, s: number, c: Col, a: number): void {
  ellipse(cx, cy + s * 0.35, s * 0.62, s * 0.5, c, a);
  ellipse(cx - s * 0.72, cy - s * 0.28, s * 0.26, s * 0.36, c, a, -0.4);
  ellipse(cx - s * 0.24, cy - s * 0.55, s * 0.27, s * 0.38, c, a, -0.12);
  ellipse(cx + s * 0.26, cy - s * 0.55, s * 0.27, s * 0.38, c, a, 0.12);
  ellipse(cx + s * 0.72, cy - s * 0.28, s * 0.26, s * 0.36, c, a, 0.4);
}

function crumbs(cx: number, cy: number, spread: number, n: number, seed: number): void {
  const rand = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = cx + (rand() - 0.5) * spread * 2;
    const y = cy + (rand() - 0.5) * spread * 0.55;
    circle(x, y, 2.5 + rand() * 4.5, rand() > 0.45 ? COOKIE_D : CHOC, 0.9);
  }
}

function sparkle(cx: number, cy: number, r: number, c: Col, a = 1): void {
  lineRaw(cx - r, cy, cx + r, cy, 5, c, a);
  lineRaw(cx, cy - r, cx, cy + r, 5, c, a);
  circle(cx, cy, 4, c, a);
}

// ---------------------------------------------------------------- kitchen

function drawRoom(): void {
  for (let y = 0; y < 792; y++) {
    rect(0, y, W, 1, mix(WALL_TOP, WALL_BOT, y / 792));
  }
  // Warm pool of light behind the heroes.
  ellipse(470, 470, 430, 400, mix(WALL_TOP, WHITE, 0.5), 0.35);
  ellipse(470, 470, 300, 285, mix(WALL_TOP, WHITE, 0.65), 0.3);

  // Floor planks.
  rect(0, 792, W, H - 792, FLOOR);
  for (let y = 792; y < H; y++) {
    rect(0, y, W, 1, mix(FLOOR, FLOOR_D, (y - 792) / (H - 792) * 0.7));
  }
  for (const y of [852, 918, 982]) rect(0, y, W, 5, FLOOR_D, 0.55);
  const rand = rng(4242);
  for (let i = 0; i < 26; i++) {
    const x = rand() * W;
    const y = 800 + rand() * 210;
    lineRaw(x, y, x + 40 + rand() * 70, y, 3, FLOOR_D, 0.35);
  }
  rect(0, 766, W, 26, mix(WALL_BOT, INK, 0.18)); // baseboard
  rect(0, 766, W, 5, mix(WALL_BOT, WHITE, 0.25));

  // Rug under the dog.
  ellipse(450, 908, 345, 86, RUST, 1, 0, mix(RUST, INK, 0.35));
  ellipse(450, 908, 300, 68, mix(RUST, CREAM, 0.35));
  ellipse(450, 908, 238, 50, mix(RUST, CREAM, 0.12));
  ellipseStroke(450, 908, 268, 59, 5, mix(RUST, INK, 0.2), 0.6);
}

function drawWindow(): void {
  // Frame and night sky.
  rrect(262, 58, 290, 242, 18, WOOD_D, 1, INK);
  rrect(280, 76, 254, 206, 12, NIGHT);
  for (let y = 76; y < 282; y++) {
    rect(282, y, 250, 1, mix(NIGHT, NIGHT_D, (y - 76) / 206), 0.85);
  }
  // Stars.
  const rand = rng(1234);
  for (let i = 0; i < 42; i++) {
    const x = 292 + rand() * 230;
    const y = 86 + rand() * 150;
    circle(x, y, 1.6 + rand() * 2.2, MOON, 0.55 + rand() * 0.45);
  }
  sparkle(330, 118, 11, MOON, 0.9);
  sparkle(500, 196, 9, MOON, 0.8);
  // Crescent moon.
  circle(468, 128, 34, MOON);
  circle(486, 118, 30, mix(NIGHT, NIGHT_D, 0.25));
  // Distant rooftops / hills.
  ellipse(340, 292, 130, 52, NIGHT_D);
  ellipse(490, 296, 120, 60, mix(NIGHT_D, BLACK, 0.3));
  for (const [x, y] of [[330, 252], [378, 262], [452, 256]] as Pt[]) {
    rect(x, y, 13, 16, GOLD, 0.9);
  }
  // Mullions and sill.
  rect(400, 76, 12, 206, WOOD_D);
  rect(280, 172, 254, 12, WOOD_D);
  rrect(248, 292, 318, 22, 8, WOOD, 1, INK);
  // Curtains.
  poly([[262, 58], [330, 58], [306, 200], [322, 300], [268, 300], [258, 180]], RUST, 1, INK);
  poly([[552, 58], [486, 58], [510, 200], [494, 300], [546, 300], [556, 180]], RUST, 1, INK);
  for (const x of [284, 302]) curve([[x, 74], [x - 8, 180], [x, 288]], 6, mix(RUST, INK, 0.3), 0.6);
  for (const x of [514, 532]) curve([[x, 74], [x + 8, 180], [x, 288]], 6, mix(RUST, INK, 0.3), 0.6);
  rect(252, 48, 310, 12, WOOD_D);
  circle(250, 54, 11, GOLD_D, 1, INK);
  circle(564, 54, 11, GOLD_D, 1, INK);
  // Little plant on the sill.
  poly([[352, 292], [392, 292], [384, 258], [360, 258]], TEAL, 1, INK);
  for (const [x, y, r] of [[356, 240, -0.7], [372, 226, 0], [388, 240, 0.7]] as const) {
    ellipse(x, y, 11, 26, mix(TEAL, [70, 150, 80], 0.55), 1, r, INK);
  }
}

function drawPansAndClock(): void {
  // Hanging pans, plain shapes on a rail above the fridge.
  lineRaw(48, 84, 228, 84, 9, WOOD_D);
  circle(46, 84, 10, GOLD_D, 1, INK);
  circle(230, 84, 10, GOLD_D, 1, INK);
  const pans: readonly (readonly [number, number, number, Col])[] = [
    [88, 178, 44, GREY_D],
    [168, 196, 54, mix(GREY_D, INK, 0.25)],
    [222, 150, 30, mix(TEAL_D, GREY_D, 0.4)],
  ];
  for (const [x, y, r, c] of pans) {
    line(x, 84, x, y - r + 8, 10, INK);
    circle(x, y, r, c, 1, INK);
    circle(x, y, r * 0.72, mix(c, WHITE, 0.16));
    arc(x, y, r * 0.5, Math.PI * 1.05, Math.PI * 1.55, 7, WHITE, 0.35);
    circle(x, y - r + 4, 7, GOLD_D, 1, INK);
  }
  // Plain wall clock, no numerals.
  circle(638, 118, 46, CREAM, 1, WOOD_D);
  circle(638, 118, 38, WHITE);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circle(638 + Math.cos(a) * 30, 118 + Math.sin(a) * 30, i % 3 === 0 ? 4 : 2.4, INK);
  }
  lineRaw(638, 118, 622, 98, 8, INK);
  lineRaw(638, 118, 662, 128, 6, INK);
  circle(638, 118, 6, RED, 1, INK);
}

function drawCabinets(): void {
  // Upper cabinets, top right.
  rrect(702, 58, 288, 196, 14, TEAL, 1, INK);
  rrect(720, 78, 116, 156, 10, TEAL_L, 0.55, TEAL_D);
  rrect(852, 78, 120, 156, 10, TEAL_L, 0.55, TEAL_D);
  circle(822, 158, 9, GOLD, 1, INK);
  circle(866, 158, 9, GOLD, 1, INK);
  rect(702, 246, 288, 10, TEAL_D);
  // Warm under-cabinet light.
  poly([[712, 256], [980, 256], [996, 330], [696, 330]], GOLD, 0.16);
  // Backsplash tiles behind the counter.
  rect(604, 300, 396, 242, mix(TEAL_L, CREAM, 0.45), 0.75);
  for (let x = 604; x <= 1000; x += 56) rect(x, 300, 4, 242, TEAL_D, 0.28);
  for (let y = 300; y <= 542; y += 54) rect(604, y, 396, 4, TEAL_D, 0.28);
  // Shelf with plain mugs and jars.
  rrect(612, 318, 150, 14, 6, WOOD, 1, INK);
  const mugs: readonly (readonly [number, Col])[] = [
    [640, RUST], [686, GOLD], [730, TEAL],
  ];
  for (const [x, c] of mugs) {
    rrect(x - 17, 282, 34, 38, 7, c, 1, INK);
    arc(x + 22, 301, 11, -Math.PI / 2, Math.PI / 2, 6, c);
  }
}

function jarShape(x: number, y: number, w: number, h: number, c: Col, lid: Col): void {
  rrect(x, y, w, h, 10, c, 1, INK);
  rrect(x - 3, y - 14, w + 6, 18, 7, lid, 1, INK);
  rect(x + 8, y + 10, 8, h - 24, WHITE, 0.35);
}

function drawFridge(): void {
  // Fridge body, door swung open toward the dog.
  ellipse(150, 866, 150, 26, INK, 0.22);
  rrect(36, 296, 190, 566, 22, mix(TEAL, CREAM, 0.25), 1, INK);
  rrect(54, 316, 154, 526, 16, mix(CREAM, GLASS, 0.45), 1, TEAL_D);
  // Shelves of plain, unlabelled food shapes.
  for (const y of [452, 592, 722]) rect(58, y, 146, 10, TEAL_L, 0.9);
  jarShape(72, 386, 42, 62, RUST, GOLD_D);
  jarShape(128, 396, 38, 52, GOLD, TEAL_D);
  // Milk bottle, blank.
  poly([[176, 448], [176, 402], [186, 384], [196, 384], [206, 402], [206, 448]], WHITE, 1, INK);
  rect(182, 370, 18, 16, RED);
  // Cheese wedge and carrots.
  tri(70, 588, 140, 588, 140, 532, GOLD);
  lineRaw(70, 588, 140, 532, 6, GOLD_D);
  circle(112, 568, 8, GOLD_D, 0.7);
  circle(128, 580, 6, GOLD_D, 0.7);
  for (const x of [162, 186]) {
    tri(x - 11, 536, x + 11, 536, x, 590, RUST);
    curve([[x, 536], [x - 8, 512]], 6, mix(TEAL, [70, 150, 80], 0.6));
    curve([[x, 536], [x + 9, 514]], 6, mix(TEAL, [70, 150, 80], 0.6));
  }
  jarShape(70, 648, 46, 70, TEAL_L, RUST);
  ellipse(160, 686, 38, 32, mix(RED, PINK, 0.35), 1, 0, INK); // round fruit
  curve([[160, 656], [168, 640]], 6, WOOD_D);
  ellipse(180, 642, 16, 8, mix(TEAL, [70, 150, 80], 0.6), 1, -0.5);
  // Crisper drawer with greens.
  rrect(62, 742, 138, 84, 12, mix(GLASS, TEAL_L, 0.4), 0.85, TEAL_D);
  for (const x of [92, 130, 168]) {
    ellipse(x, 782, 26, 30, mix(TEAL, [90, 170, 90], 0.55), 0.95, 0, TEAL_D);
  }
  // Open door panel, angled out; the dog's paw holds its edge.
  poly(
    [[222, 312], [316, 364], [316, 816], [222, 848]],
    mix(TEAL, CREAM, 0.42), 1, INK,
  );
  poly(
    [[238, 344], [300, 382], [300, 786], [238, 812]],
    mix(CREAM, GLASS, 0.5), 1, TEAL_D,
  );
  for (const y of [500, 640]) {
    lineRaw(244, y + 26, 296, y + 40, 9, TEAL_L);
  }
  jarShape(252, 420, 34, 52, GOLD, RUST);
  jarShape(252, 560, 34, 52, RUST, TEAL_D);
  jarShape(252, 700, 34, 52, TEAL_L, GOLD_D);
  // Cool light spilling out.
  poly([[226, 330], [330, 390], [360, 850], [226, 850]], GLASS, 0.14);
}

function drawCounter(): void {
  ellipse(830, 868, 190, 24, INK, 0.2);
  // Base cabinets.
  rrect(668, 566, 322, 296, 12, TEAL, 1, INK);
  rrect(688, 592, 132, 238, 10, TEAL_L, 0.5, TEAL_D);
  rrect(836, 592, 134, 238, 10, TEAL_L, 0.5, TEAL_D);
  circle(800, 706, 9, GOLD, 1, INK);
  circle(856, 706, 9, GOLD, 1, INK);
  rect(668, 838, 322, 24, TEAL_D);
  // Wooden worktop.
  rrect(648, 532, 356, 42, 14, WOOD, 1, INK);
  rect(662, 544, 328, 6, mix(WOOD, CREAM, 0.4), 0.7);
  for (const x of [700, 790, 880, 950]) {
    lineRaw(x, 560, x + 44, 560, 4, WOOD_D, 0.55);
  }
  // Sink and faucet, plain shapes.
  ellipse(918, 550, 62, 15, GREY_D, 1, 0, INK);
  ellipse(918, 548, 50, 10, GREY_L);
  curve([[958, 536], [958, 478], [930, 458], [902, 470]], 13, GREY_D, 1, INK);
  circle(958, 536, 12, GREY, 1, INK);
  lineRaw(902, 470, 902, 486, 11, GREY_D);
  // A small potted herb by the sink.
  poly([[966, 532], [998, 532], [992, 500], [972, 500]], RUST, 1, INK);
  for (const [x, y, r] of [[970, 482, -0.6], [982, 470, 0], [994, 482, 0.6]] as const) {
    ellipse(x, y, 8, 20, mix(TEAL, [70, 150, 80], 0.55), 1, r, INK);
  }
}

// Snack jar, back layer: glass body and the cookies inside.
// The raccoon's reaching paw is drawn over this, then a glass front
// layer is added so the paw reads as inside the jar.
function drawJarBack(): void {
  ellipse(758, 540, 86, 16, INK, 0.2);
  rrect(684, 392, 148, 146, 26, mix(GLASS, CREAM, 0.35), 0.92, INK);
  cookie(724, 496, 34, 11);
  cookie(782, 500, 36, 12);
  cookie(752, 456, 33, 13);
  cookie(712, 452, 26, 14);
  cookie(796, 452, 27, 15);
  crumbs(758, 522, 52, 16, 99);
  // Rim and dark mouth of the jar.
  ellipse(758, 394, 76, 22, TEAL_D, 1, 0, INK);
  ellipse(758, 394, 62, 15, mix(INK, CHOC, 0.4));
  // Lid leaning against the jar on the worktop, plain gold.
  ellipse(856, 492, 30, 52, GOLD, 1, 0.5, INK);
  ellipse(856, 492, 19, 38, GOLD_D, 0.75, 0.5);
  circle(846, 456, 11, GOLD_D, 1, INK);
}

// ------------------------------------------------------------------- dog

function drawDog(): void {
  ellipse(452, 902, 268, 44, INK, 0.2); // ground shadow

  // Wagging tail behind the body, tip cream.
  curve([[618, 806], [692, 782], [722, 706]], 52, DOG, 1, INK);
  circle(722, 700, 30, DOG_L, 1, INK);
  curve([[700, 748], [716, 714]], 8, DOG_D, 0.6);

  // Sitting body: big proud pear shape.
  ellipse(445, 708, 226, 208, DOG, 1, 0, INK);
  ellipse(560, 742, 110, 158, DOG_D, 0.38, -0.25); // soft side shade
  ellipse(330, 660, 96, 140, DOG_L, 0.5, 0.3); // soft light
  // Cream belly and chest fluff.
  ellipse(445, 748, 132, 148, MUZZLE, 0.96);
  for (const [x, y, r] of [
    [372, 620, 42], [445, 600, 50], [518, 620, 42],
    [398, 656, 40], [492, 656, 40],
  ] as const) {
    circle(x, y, r, MUZZLE);
  }
  ellipse(445, 760, 104, 122, mix(MUZZLE, WHITE, 0.35), 0.8);

  // Haunches and big front feet with toe lines.
  ellipse(292, 806, 96, 104, DOG, 1, 0.35, INK);
  ellipse(602, 806, 96, 104, DOG, 1, -0.35, INK);
  ellipse(292, 828, 62, 72, DOG_D, 0.35, 0.35);
  ellipse(602, 828, 62, 72, DOG_D, 0.35, -0.35);
  for (const fx of [298, 598]) {
    ellipse(fx, 898, 82, 38, DOG_L, 1, 0, INK);
    for (const off of [-34, 0, 34]) {
      curve([[fx + off, 872], [fx + off, 894]], 6, DOG_D, 0.85);
    }
    ellipse(fx, 884, 20, 13, PINK, 0.55); // hint of paw pad
  }

  // Left foreleg stretched out, paw proudly holding the fridge door open.
  curve([[348, 668], [306, 628], [296, 596]], 58, DOG, 1, INK);
  ellipse(298, 588, 42, 36, DOG_L, 1, -0.35, INK);
  for (const off of [-18, 2, 20]) {
    curve([[282 + off, 566], [278 + off, 588]], 6, DOG_D, 0.9);
  }

  // Right foreleg raised high, giving the raccoon a boost.
  curve([[548, 640], [574, 512], [580, 392]], 56, DOG, 1, INK);
  ellipse(582, 368, 44, 38, DOG_L, 1, 0.2, INK);
  for (const off of [-20, 0, 20]) {
    curve([[582 + off, 342], [582 + off, 364]], 6, DOG_D, 0.9);
  }
  ellipse(582, 380, 18, 12, PINK, 0.6);

  // Floppy ears behind the head.
  ellipse(282, 452, 58, 138, DOG_D, 1, 0.32, INK);
  ellipse(618, 452, 58, 138, DOG_D, 1, -0.32, INK);
  ellipse(292, 470, 30, 96, mix(DOG_D, PINK_D, 0.28), 0.85, 0.32);
  ellipse(608, 470, 30, 96, mix(DOG_D, PINK_D, 0.28), 0.85, -0.32);
  curve([[262, 380], [246, 500]], 8, mix(DOG_D, INK, 0.3), 0.55);
  curve([[638, 380], [654, 500]], 8, mix(DOG_D, INK, 0.3), 0.55);

  // Big dopey head.
  ellipse(450, 432, 176, 152, DOG, 1, 0, INK);
  ellipse(352, 386, 92, 78, DOG_L, 0.55, -0.3);
  ellipse(556, 486, 74, 88, DOG_D, 0.3, -0.3);
  // Fur tuft between cap and raccoon.
  tri(438, 292, 466, 246, 486, 296, DOG, 1);
  tri(470, 296, 506, 258, 514, 304, DOG, 1);
  curve([[466, 252], [480, 292]], 6, DOG_D, 0.7);

  // Muzzle, nose, grin and lolling tongue.
  ellipse(450, 506, 108, 78, MUZZLE, 1, 0, INK);
  ellipse(450, 466, 42, 30, BLACK, 1, 0, INK);
  ellipse(436, 456, 15, 9, WHITE, 0.75, -0.4);
  curve([[450, 494], [450, 516]], 7, INK);
  arc(414, 508, 38, Math.PI * 0.12, Math.PI * 0.72, 8, INK);
  arc(486, 508, 38, Math.PI * 0.28, Math.PI * 0.88, 8, INK);
  // Tongue hanging out, rounded via stacked ellipses.
  ellipse(450, 562, 40, 52, PINK, 1, 0, INK);
  ellipse(450, 596, 34, 30, PINK);
  ellipseStroke(450, 562, 40, 52, 6, PINK_D, 0.0);
  curve([[450, 528], [450, 600]], 6, PINK_D, 0.8);
  ellipse(434, 556, 12, 26, mix(PINK, WHITE, 0.45), 0.7, 0.15);
  // One happy fang peeking out.
  tri(382, 534, 402, 534, 392, 560, WHITE);
  lineRaw(382, 534, 392, 560, 4, INK, 0.7);
  lineRaw(402, 534, 392, 560, 4, INK, 0.7);

  // Happy closed-arc eyes and raised brows.
  arc(372, 430, 34, Math.PI * 1.08, Math.PI * 1.92, 11, INK);
  arc(528, 430, 34, Math.PI * 1.08, Math.PI * 1.92, 11, INK);
  arc(372, 396, 30, Math.PI * 1.15, Math.PI * 1.75, 8, DOG_D);
  arc(528, 396, 30, Math.PI * 1.25, Math.PI * 1.85, 8, DOG_D);
  // Blushing cheeks and freckle dots.
  ellipse(322, 492, 34, 20, PINK, 0.5, -0.2);
  ellipse(578, 492, 34, 20, PINK, 0.5, 0.2);
  for (const [x, y] of [[392, 500], [404, 512], [508, 500], [496, 512]] as Pt[]) {
    circle(x, y, 3.4, DOG_D, 0.8);
  }

  // Too-small guard cap, tilted proudly on one side of the head.
  ellipse(372, 306, 104, 58, NAVY, 1, -0.16, INK);
  ellipse(344, 284, 58, 34, mix(NAVY, WHITE, 0.22), 0.8, -0.16);
  ellipse(372, 330, 118, 26, NAVY_D, 1, -0.16, INK); // brim
  ellipse(372, 324, 118, 20, NAVY, 1, -0.16);
  circle(372, 252, 13, GOLD, 1, INK); // cap button
  circle(372, 300, 19, GOLD, 1, INK); // plain gold disc, no lettering
  circle(372, 300, 11, mix(GOLD, WHITE, 0.35));
  curve([[292, 316], [372, 296], [452, 316]], 6, GOLD_D, 0.85);

  // Red collar and plain gold badge disc on the chest.
  arc(450, 516, 152, Math.PI * 0.22, Math.PI * 0.78, 36, RED);
  arc(450, 516, 152, Math.PI * 0.22, Math.PI * 0.78, 6, mix(RED, INK, 0.35));
  for (const t of [0.32, 0.42, 0.58, 0.68]) {
    const a = Math.PI * t;
    circle(450 + Math.cos(a) * 152, 516 + Math.sin(a) * 152, 6, GOLD, 1, INK);
  }
  lineRaw(450, 652, 450, 668, 10, GOLD_D);
  circle(450, 706, 44, GOLD, 1, INK); // badge: plain disc, no lettering
  circle(450, 706, 33, mix(GOLD, WHITE, 0.28));
  circle(450, 706, 22, GOLD);
  ellipse(434, 690, 13, 9, WHITE, 0.75, -0.5);
  sparkle(502, 668, 14, GOLD, 0.95);
  sparkle(398, 742, 10, GOLD, 0.8);
}

// --------------------------------------------------------------- raccoon

function drawRaccoon(): void {
  // Striped tail curling down behind the body toward the jar.
  const tail: readonly Pt[] = [
    [622, 292], [656, 318], [676, 356], [680, 398], [668, 436],
  ];
  for (const [x, y] of tail) circle(x, y, 34, INK);
  tail.forEach(([x, y], i) => {
    circle(x, y, 28, i % 2 === 0 ? GREY : GREY_D);
  });
  circle(668, 436, 24, GREY_D);

  // Body standing tall on the dog's head.
  ellipse(578, 252, 60, 74, GREY, 1, -0.08, INK);
  ellipse(578, 272, 38, 52, GREY_L);
  ellipse(612, 262, 24, 52, GREY_D, 0.4, -0.15);
  // Feet planted on the dog, one on the boosting paw.
  ellipse(540, 330, 30, 17, GREY_D, 1, -0.15, INK);
  ellipse(596, 336, 30, 17, GREY_D, 1, 0.15, INK);
  for (const fx of [540, 596]) {
    for (const off of [-14, 2, 16]) {
      curve([[fx + off, 324], [fx + off, 338]], 4.5, INK, 0.75);
    }
  }

  // Left arm lifted high, holding a cookie in triumph.
  curve([[536, 226], [500, 206], [492, 196]], 30, GREY, 1, INK);
  cookie(478, 168, 40, 21);
  ellipse(494, 192, 20, 16, GREY_D, 1, -0.4, INK);
  for (const off of [-12, 2, 14]) {
    curve([[486 + off, 182], [490 + off, 198]], 4.5, INK, 0.8);
  }
  sparkle(424, 128, 12, GOLD, 0.95);
  sparkle(536, 112, 9, GOLD, 0.85);

  // Right arm reaching deep into the snack jar.
  curve([[618, 238], [676, 316], [724, 392], [742, 428]], 30, GREY, 1, INK);
  ellipse(744, 436, 22, 18, GREY_D, 1, 0.4, INK);

  // Head with pointy ears and cheek tufts.
  tri(528, 128, 540, 76, 576, 112, GREY);
  tri(628, 128, 616, 76, 580, 112, GREY);
  lineRaw(528, 128, 540, 76, 6, INK);
  lineRaw(540, 76, 576, 112, 6, INK);
  lineRaw(628, 128, 616, 76, 6, INK);
  lineRaw(616, 76, 580, 112, 6, INK);
  tri(540, 116, 546, 92, 564, 110, PINK);
  tri(616, 116, 610, 92, 592, 110, PINK);
  tri(522, 176, 492, 196, 526, 212, GREY);
  tri(634, 176, 664, 196, 630, 212, GREY);
  circle(578, 164, 62, GREY, 1, INK);
  ellipse(552, 128, 34, 24, mix(GREY, WHITE, 0.3), 0.7, -0.3);
  // Bandit mask across the eyes.
  ellipse(578, 162, 60, 31, GREY_D, 1, 0.03);
  ellipse(578, 150, 60, 20, mix(GREY_D, WHITE, 0.14), 0.8, 0.03);
  // Eyes glancing sideways toward the jar, delighted.
  circle(550, 160, 14, WHITE, 1, INK);
  circle(606, 160, 14, WHITE, 1, INK);
  circle(557, 162, 7.5, BLACK);
  circle(613, 162, 7.5, BLACK);
  circle(560, 158, 2.8, WHITE);
  circle(616, 158, 2.8, WHITE);
  arc(550, 140, 16, Math.PI * 1.15, Math.PI * 1.8, 6, INK);
  arc(606, 140, 16, Math.PI * 1.2, Math.PI * 1.85, 6, INK);
  // Muzzle, nose and a pleased grin with one tooth.
  ellipse(578, 200, 36, 27, GREY_L, 1, 0, INK);
  ellipse(578, 188, 13, 9, BLACK, 1, 0, INK);
  ellipse(573, 185, 4.5, 3, WHITE, 0.8);
  arc(578, 196, 24, Math.PI * 0.15, Math.PI * 0.85, 6.5, INK);
  poly([[588, 212], [602, 210], [596, 226]], WHITE, 1, INK);
  ellipse(528, 196, 15, 9, PINK, 0.55);
  ellipse(628, 196, 15, 9, PINK, 0.55);
}

// Glass front over the jar so the raccoon's paw reads as inside it.
function drawJarFront(): void {
  rrect(684, 392, 148, 146, 26, GLASS, 0.16);
  ellipseStroke(758, 466, 74, 72, 7, mix(TEAL_D, INK, 0.2), 0.85);
  lineRaw(706, 428, 706, 506, 13, WHITE, 0.5);
  lineRaw(726, 420, 726, 462, 8, WHITE, 0.4);
  ellipse(758, 394, 76, 22, TEAL_D, 0.0);
  arc(758, 394, 68, Math.PI * 0.05, Math.PI * 0.95, 9, TEAL_D, 0.9);
  sparkle(824, 420, 11, WHITE, 0.9);
}

// ------------------------------------------------------------ foreground

function drawForeground(): void {
  // Paw-print trail from the fridge, past the dog, to the counter.
  pawPrint(168, 922, 26, INK, 0.28);
  pawPrint(238, 958, 28, INK, 0.3);
  pawPrint(352, 972, 27, INK, 0.26);
  pawPrint(560, 966, 28, INK, 0.28);
  pawPrint(688, 940, 26, INK, 0.3);

  // Scattered cookies and crumbs on the floor.
  cookie(168, 856, 32, 31);
  cookie(668, 892, 36, 32);
  cookie(726, 946, 30, 33);
  cookie(120, 968, 28, 34);
  crumbs(220, 900, 90, 26, 555);
  crumbs(690, 920, 110, 30, 777);
  crumbs(450, 950, 180, 22, 888);

  // Spilled snack bag, plain stripes only, cookies tumbling out.
  ellipse(892, 962, 118, 26, INK, 0.22);
  poly(
    [[812, 852], [946, 826], [978, 946], [848, 974]],
    RUST, 1, INK,
  );
  poly([[826, 896], [960, 872], [970, 916], [838, 940]], GOLD, 0.95);
  poly([[838, 940], [970, 916], [978, 946], [848, 974]], TEAL, 0.95);
  ellipse(878, 842, 70, 24, mix(RUST, INK, 0.25), 1, -0.14, INK);
  ellipse(878, 842, 54, 16, mix(INK, CHOC, 0.35), 1, -0.14);
  cookie(852, 836, 27, 41);
  cookie(906, 828, 25, 42);
  cookie(792, 884, 29, 43);
  cookie(762, 934, 26, 44);
  crumbs(820, 920, 90, 30, 999);

  // A cookie escaping toward the bottom corner, motion arcs behind it.
  arc(952, 736, 44, Math.PI * 0.7, Math.PI * 1.25, 7, INK, 0.4);
  arc(952, 736, 66, Math.PI * 0.75, Math.PI * 1.2, 7, INK, 0.28);
  cookie(952, 736, 30, 51);

  // Warm vignette to settle the corners.
  for (let y = 0; y < H; y += 4) {
    for (let x = 0; x < W; x += 4) {
      const d = Math.hypot(x - 512, y - 512) / 724;
      if (d > 0.72) {
        const a = Math.min(0.2, (d - 0.72) * 0.55);
        rect(x, y, 4, 4, mix(INK, RUST, 0.3), a);
      }
    }
  }
}

// ------------------------------------------------------------------- PNG

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcInput = new Uint8Array(4 + data.length);
  crcInput.set(out.subarray(4, 8), 0);
  crcInput.set(data, 4);
  view.setUint32(8 + data.length, crc32(crcInput));
  return out;
}

function encodePng(): Uint8Array {
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, W);
  ihdrView.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const raw = new Uint8Array(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    raw.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });

  const parts = [signature, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const png = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

// ------------------------------------------------------------------ main

drawRoom();
drawWindow();
drawPansAndClock();
drawCabinets();
drawFridge();
drawCounter();
drawJarBack();
drawDog();
drawRaccoon();
drawJarFront();
drawForeground();

const png = encodePng();
if (W !== 1024 || H !== 1024) throw new Error(`expected 1024x1024, got ${W}x${H}`);
if (png.length > 1024 * 1024) {
  throw new Error(`entry.png is ${png.length} bytes, over the 1 MiB limit`);
}
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + "/entry.png", png);
console.log(`wrote ${outDir}/entry.png (${png.length} bytes, ${W}x${H})`);
