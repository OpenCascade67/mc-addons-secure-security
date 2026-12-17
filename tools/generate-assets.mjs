// Generates every texture (PNG) and 3D model (geometry JSON) for Secure Security.
// The pixel art lives here as text grids so it is easy to tweak: each character is one pixel.
// Run with: node tools/generate-assets.mjs   (build.mjs runs it for you)

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BP = join(ROOT, "packs", "SecureSecurity_BP");
const RP = join(ROOT, "packs", "SecureSecurity_RP");

// ---------------------------------------------------------------- colours
const COLORS = {
  ".": null, // transparent
  K: "#18191c", // black
  k: "#3a3f45", // dark grey
  g: "#6b737a", // grey
  G: "#a7b0b6", // light grey
  W: "#e8ecef", // white
  N: "#1f2f5c", // navy
  n: "#142042", // dark navy
  B: "#2f4a8a", // blue
  b: "#4a6fb5", // light blue
  Y: "#e0b52e", // gold
  y: "#a8811a", // dark gold
  R: "#e02020", // red
  r: "#7a1414", // dark red
  C: "#7fe3f0", // glass / screen cyan
  c: "#1f5e66", // dark teal
  S: "#d8dcdf", // iron
  s: "#8e9499", // dark iron
  D: "#5ee6d8", // diamond
  d: "#2a9d93", // dark diamond
  L: "#b7fff6", // light diamond
  O: "#7a5230", // wood brown
  Q: "#eef2f8", // preview background
};

function rgba(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255];
}

// ---------------------------------------------------------------- tiny image + PNG writer
class Img {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
  }
  set(x, y, ch) {
    if (!(ch in COLORS)) throw new Error(`Unknown colour '${ch}'`);
    const hex = COLORS[ch];
    if (hex === null) return;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) throw new Error(`Pixel ${x},${y} outside ${this.w}x${this.h}`);
    const i = (y * this.w + x) * 4;
    this.data.set(rgba(hex), i);
  }
  rect(x, y, w, h, ch) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, ch);
    return this;
  }
  art(x, y, rows, label = "art") {
    rows.forEach((row, j) => {
      if (row.length !== rows[0].length) throw new Error(`${label}: row ${j} is ${row.length} wide, expected ${rows[0].length}`);
      [...row].forEach((ch, i) => this.set(x + i, y + j, ch));
    });
    return this;
  }
  // Copies `src` onto this image at (x, y), skipping transparent pixels.
  blit(src, x, y) {
    for (let j = 0; j < src.h; j++)
      for (let i = 0; i < src.w; i++) {
        const s = (j * src.w + i) * 4;
        if (src.data[s + 3] === 0) continue;
        this.data.set(src.data.subarray(s, s + 4), ((y + j) * this.w + x + i) * 4);
      }
    return this;
  }
  scaled(f) {
    const out = new Img(this.w * f, this.h * f);
    for (let y = 0; y < out.h; y++)
      for (let x = 0; x < out.w; x++) {
        const src = (Math.floor(y / f) * this.w + Math.floor(x / f)) * 4;
        out.data.set(this.data.subarray(src, src + 4), (y * out.w + x) * 4);
      }
    return out;
  }
  png() {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    for (let y = 0; y < this.h; y++) {
      raw[y * (this.w * 4 + 1)] = 0;
      Buffer.from(this.data.buffer, y * this.w * 4, this.w * 4).copy(raw, y * (this.w * 4 + 1) + 1);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.w, 0);
    ihdr.writeUInt32BE(this.h, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // RGBA
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk("IHDR", ihdr),
      chunk("IDAT", deflateSync(raw)),
      chunk("IEND", Buffer.alloc(0)),
    ]);
  }
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let crc = 0xffffffff;
  for (const b of buf) crc = CRC_TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function save(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}
const savePng = (path, img) => save(path, img.png());
const saveJson = (path, obj) => save(path, JSON.stringify(obj, null, 2) + "\n");

function sprite(rows, label) {
  return new Img(rows[0].length, rows.length).art(0, 0, rows, label);
}

// ---------------------------------------------------------------- item icons (16x16)
const ICONS = {
  ss_security_cap: [
    "................",
    "................",
    "................",
    "....nnnnnnnn....",
    "...nNNNNNNNNn...",
    "..nNNNNNNNNNNn..",
    "..nNNNNYYNNNNn..",
    "..nNNNYYYYNNNn..",
    "..nNNNNYYNNNNn..",
    "..nNNNNNNNNNNn..",
    ".nnnnnnnnnnnnnn.",
    ".nkkkkkkkkkkkkn.",
    "..nnnnnnnnnnnn..",
    "................",
    "................",
    "................",
  ],
  ss_security_shirt: [
    "................",
    "....nnn..nnn....",
    "..nnNNNWWNNNnn..",
    ".nNNNNNWWNNNNNn.",
    "nNNNNNNWWNNYYNNn",
    "nNNNNNNNkNNYYNNn",
    "nnnnNNNNNNNNnnnn",
    "...nNNNNkNNNn...",
    "...nNNNNNNNNn...",
    "...nWWWWWWWWn...",
    "...nNNNNNNNNn...",
    "...nNNNNkNNNn...",
    "...nNNNNNNNNn...",
    "...nnnnnnnnnn...",
    "................",
    "................",
  ],
  ss_security_pants: [
    "................",
    "...nnnnnnnnnn...",
    "...nKKKKYKKKn...",
    "...nNNNNNNNNn...",
    "...nbNNNNNNbn...",
    "...nNNNNNNNNn...",
    "...nNNNnnNNNn...",
    "...nNNn..nNNn...",
    "...nNNn..nNNn...",
    "...nNNn..nNNn...",
    "...nNNn..nNNn...",
    "...nNNn..nNNn...",
    "...nNNn..nNNn...",
    "...nNNn..nNNn...",
    "...nnnn..nnnn...",
    "................",
  ],
  ss_security_boots: [
    "................",
    "................",
    "................",
    "................",
    ".NNN.....NNN....",
    ".KkK.....KkK....",
    ".KkK.....KkK....",
    ".KkK.....KkK....",
    ".KkKKK...KkKKK..",
    ".KkkkKK..KkkkKK.",
    ".KkkkkK..KkkkkK.",
    ".ggggggg.ggggggg",
    "................",
    "................",
    "................",
    "................",
  ],
  ss_security_guide: [
    "................",
    "..yyyyyyyyyyyy..",
    "..yNNNNNNNNNNy..",
    "..yNNNNNNNNNNy..",
    "..yNNNNNNNNNNy..",
    "..yNNNNYYNNNNy..",
    "..yNNNYYYYNNNy..",
    "..yNNNYYYYNNNy..",
    "..yNNNNYYNNNNy..",
    "..yNNNNNNNNNNy..",
    "..yNNWWWWWWNNy..",
    "..yNNNNNNNNNNy..",
    "..yWWWWWWWWWWy..",
    "..yyyyyyyyyyyy..",
    "................",
    "................",
  ],
  ss_arrow_turret: [
    "................",
    "................",
    "................",
    "......kkkkkk....",
    "....KKKKKKKKKK..",
    "KKKKKggggggggRK.",
    "KKKKKgggggggggK.",
    "....KKKKKKKKKK..",
    "........KK......",
    ".......GGGG.....",
    "......GGGGGG....",
    ".....GGsGGsGG...",
    "....GGGGGGGGGG..",
    "...ssssssssssss.",
    "................",
    "................",
  ],
  ss_keypad_door: [
    "....ssssssss....",
    "....sGGGGGGs....",
    "....sGCCCCGs....",
    "....sGCCCCGs....",
    "....sGGGGGGs....",
    "....sGGGGGGs....",
    "....sGGGKKGs....",
    "....sGGGKKGs....",
    "....sGGGKKGs....",
    "....sGGGRKGs....",
    "....sGGGGGGs....",
    "....sGGGGGGs....",
    "....sGGGGGGs....",
    "....sGGGGGGs....",
    "....sGGGGGGs....",
    "....ssssssss....",
  ],
  // Icons used only inside the guide book menu
  ss_icon_security_camera: [
    "................",
    "................",
    "................",
    "...NNNNNNNNN....",
    "..KGGGGGGGGG....",
    ".KCKGGGGGGRG....",
    ".KCKGGGGGGGGkkss",
    ".KCKGGGGGGGG..ss",
    "..KGGGGGGGGG..ss",
    "...GGGGGGGGG..ss",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  ss_icon_hanging_camera: [
    "................",
    "....ssssssss....",
    "......kk........",
    "......kk........",
    "..NNNNNNNNNNN...",
    "..KGGGGGGGGGG...",
    ".KCKGGGGGGGRG...",
    ".KCKGGGGGGGGG...",
    ".KCKGGGGGGGGG...",
    "..KGGGGGGGGGG...",
    "...GGGGGGGGGG...",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  ss_icon_monitor: [
    "................",
    ".KKKKKKKKKKKKKK.",
    ".KnnnnnnnnnnnnK.",
    ".KnWWnWWnWWnnnK.",
    ".KnWWnWWnWWnnnK.",
    ".KnnnnnnnnnnnnK.",
    ".KnWWnnnnnnnnnK.",
    ".KnnnnnnnnnnnnK.",
    ".KnnnnnnnnnnnnK.",
    ".KKKKKKKKKKKKKK.",
    ".......kk.......",
    ".....kkkkkk.....",
    "................",
    ".gggggggggggggg.",
    ".gKgKgKgKgKgKgg.",
    ".gggggggggggggg.",
  ],
  ss_icon_laser_beamer: [
    "................",
    "................",
    "................",
    ".............ss.",
    ".............ss.",
    "........kkkkkss.",
    "....GGGGkkkkkss.",
    "RRRrGGGGkkkkkss.",
    "....GGGGkkkkkss.",
    "........kkkkkss.",
    ".............ss.",
    ".............ss.",
    "................",
    "................",
    "................",
    "................",
  ],
};

// ---------------------------------------------------------------- block textures
function reinforced(base, light, dark, bolt) {
  const img = new Img(16, 16).rect(0, 0, 16, 16, base);
  img.rect(0, 0, 16, 1, dark).rect(0, 15, 16, 1, dark).rect(0, 0, 1, 16, dark).rect(15, 0, 1, 16, dark);
  img.rect(1, 1, 14, 1, light).rect(1, 1, 1, 14, light);
  img.rect(1, 14, 14, 1, dark).rect(14, 1, 1, 14, dark);
  img.rect(2, 7, 12, 1, dark).rect(2, 8, 12, 1, light);
  img.rect(7, 2, 1, 12, dark).rect(8, 2, 1, 12, light);
  for (const [x, y] of [[3, 3], [11, 3], [3, 11], [11, 11]]) {
    img.rect(x, y, 2, 2, bolt);
    img.set(x, y, light);
  }
  return img;
}

const DOOR_LOWER = [
  "sGGGGGGGGGGGGGGs",
  "sGGGGGGGGGGGGGGs",
  "sGGGGGGGKKKKKKKs",
  "sGGGGGGGKCCCCCKs",
  "sGGGGGGGKKKKKKKs",
  "sGGGGGGGKWKWKWKs",
  "sGGGGGGGKKKKKKKs",
  "sGGGGGGGKWKWKWKs",
  "sGGGGGGGKKKKKKKs",
  "sGGGGGGGKWKWKWKs",
  "sGGGGGGGKKKKKKKs",
  "sGGGGGGGKWKWKWKs",
  "sGGGGGGGKKKKKKKs",
  "sGGGGGGGGGGGGGGs",
  "sGGGGGGGGGGGGGGs",
  "ssssssssssssssss",
];
const DOOR_UPPER = [
  "ssssssssssssssss",
  "sGGGGGGGGGGGGGGs",
  "sGGssssssssssGGs",
  "sGGsCCCssCCCsGGs",
  "sGGsCWCssCWCsGGs",
  "sGGsCCCssCCCsGGs",
  "sGGssssssssssGGs",
  "sGGsCCCssCCCsGGs",
  "sGGsCCCssCCCsGGs",
  "sGGsCCCssCCCsGGs",
  "sGGssssssssssGGs",
  "sGGGGGGGGGGGGGGs",
  "sGGGGGGGGGGGGGGs",
  "sGGGGGGGGGGGGGGs",
  "sGGGGGGGGGGGGGGs",
  "sGGGGGGGGGGGGGGs",
];

// Shared 64x64 texture for the cameras, monitor, laser beamer and turret.
// Row 0-3 holds 16 solid colour cells (4x4 each); detail tiles sit below.
const CELLS = "NnKkgGWRrCcYSsOB";
const LENS = [0, 16, 8, 8];
const SCREEN = [16, 16, 16, 12];
const KEYS = [32, 16, 16, 6];

function devicesAtlas() {
  const img = new Img(64, 64);
  [...CELLS].forEach((ch, i) => img.rect(i * 4, 0, 4, 4, ch));
  img.art(LENS[0], LENS[1], [
    "KKKKKKKK",
    "KkkkkkkK",
    "KkkCCkkK",
    "KkCCCCkK",
    "KkCCCCkK",
    "KkkCCkkK",
    "KkkkkkkK",
    "KKKKKKKK",
  ], "lens");
  img.art(SCREEN[0], SCREEN[1], [
    "nnnnnnnnnnnnnnnn",
    "nWWWWnWWWWnWWWWn",
    "nWbbWnWbbWnWbbWn",
    "nWWWWnWWWWnWWWWn",
    "nnnnnnnnnnnnnnnn",
    "nWWWWnnnnnnnnnnn",
    "nWYYWnnnnnnnnnnn",
    "nWWWWnnnnnnnnnnn",
    "nnnnnnnnnnnnnnnn",
    "nnnnnnnnnnnnnnnn",
    "nnnnnnnnnnnnnnnn",
    "kkkkkkkkkkkkkkkk",
  ], "screen");
  img.art(KEYS[0], KEYS[1], [
    "gggggggggggggggg",
    "gKgKgKgKgKgKgKgK",
    "gggggggggggggggg",
    "gKgKgKgKgKgKgKgK",
    "gggggggggggggggg",
    "ggKKKKKKKKKKKggg",
  ], "keys");
  return img;
}

// ---------------------------------------------------------------- armor textures (64x32)
function armorLayer1() {
  const img = new Img(64, 32);
  // --- Cap (head box at uv 0,0; faces 8x8)
  img.rect(8, 0, 8, 8, "N").rect(8, 0, 8, 1, "n").rect(8, 7, 8, 1, "n").rect(8, 0, 1, 8, "n").rect(15, 0, 1, 8, "n");
  img.rect(11, 2, 2, 2, "B");
  for (const x of [0, 16, 24]) img.rect(x, 8, 8, 3, "N").rect(x, 11, 8, 1, "n"); // right, left, back
  img.rect(8, 8, 8, 4, "N").rect(8, 12, 8, 1, "n"); // front with brim line
  img.rect(11, 9, 2, 2, "Y"); // badge

  // --- Shirt (body box at uv 16,16: top 20,16 / bottom 28,16 / right 16,20 / front 20,20 / left 28,20 / back 32,20)
  img.rect(20, 16, 8, 4, "N").rect(28, 16, 8, 4, "N");
  img.art(20, 20, [
    "nNnWWnNn",
    "NNNnnNNN",
    "NYYNkNNN",
    "NYYNNNNN",
    "NNNNkNNN",
    "NNNNNNNN",
    "NNNNkNNN",
    "NNNNNNNN",
    "NNNNkNNN",
    "NNNNNNNN",
    "NNNNkNNN",
    "nnnnnnnn",
  ], "shirt front");
  img.art(32, 20, [
    "nNNNNNNn",
    "NNNNNNNN",
    "NNNNNNNN",
    "WWWWWWWW",
    "WkWkkWkW",
    "WWWWWWWW",
    "NNNNNNNN",
    "NNNNNNNN",
    "NNNNNNNN",
    "NNNNNNNN",
    "NNNNNNNN",
    "nnnnnnnn",
  ], "shirt back");
  for (const x of [16, 28]) img.rect(x, 20, 4, 11, "N").rect(x, 31, 4, 1, "n");
  // Sleeves (arm box at uv 40,16): short sleeves with a gold shoulder patch on the outside
  img.rect(44, 16, 4, 4, "N");
  for (const x of [40, 44, 48, 52]) img.rect(x, 20, 4, 7, "N").rect(x, 27, 4, 1, "n");
  for (const x of [40, 48]) img.rect(x + 1, 21, 2, 2, "Y");

  // --- Boots (leg box at uv 0,16: top 4,16 / bottom 8,16 / right 0,20 / front 4,20 / left 8,20 / back 12,20)
  for (const x of [0, 4, 8, 12]) {
    img.rect(x, 27, 4, 1, "N");
    img.rect(x, 28, 4, 3, "K");
    img.rect(x, 31, 4, 1, "k");
  }
  img.rect(5, 29, 2, 1, "k"); // toe shine
  img.rect(8, 16, 4, 4, "k"); // sole
  return img;
}

function armorLayer2() {
  const img = new Img(64, 32);
  // --- Pants legs
  img.rect(4, 16, 4, 4, "N");
  for (const x of [0, 4, 8, 12]) img.rect(x, 20, 4, 10, "N").rect(x, 30, 4, 2, "n");
  for (const x of [0, 8]) img.rect(x + 1, 21, 2, 2, "B"); // side pockets
  img.rect(5, 20, 1, 10, "n"); // front crease
  // --- Belt (bottom of body box)
  img.art(20, 28, ["KKKYYKKK", "NNNNNNNN", "NNNNNNNN", "NNNNNNNN"], "belt front");
  img.art(32, 28, ["KKKKKKKK", "NNNNNNNN", "NNNNNNNN", "NNNNNNNN"], "belt back");
  for (const x of [16, 28]) img.rect(x, 28, 4, 1, "K").rect(x, 29, 4, 3, "N");
  img.rect(28, 16, 8, 4, "N");
  return img;
}

// ---------------------------------------------------------------- models
const FACES = ["north", "south", "east", "west", "up", "down"];
function solid(ch) {
  const i = CELLS.indexOf(ch);
  if (i < 0) throw new Error(`No colour cell for '${ch}'`);
  return [i * 4 + 1, 1, 2, 2]; // sample the middle of the cell to avoid colour bleeding
}
function cube(origin, size, color, overrides = {}) {
  const uv = {};
  for (const f of FACES) {
    const [u, v, w, h] = overrides[f] ?? solid(color);
    uv[f] = { uv: [u, v], uv_size: [w, h] };
  }
  return { origin, size, uv };
}
function geometry(identifier, width, height, bones) {
  return {
    format_version: "1.12.0",
    "minecraft:geometry": [
      {
        description: {
          identifier,
          texture_width: width,
          texture_height: height,
          visible_bounds_width: 2,
          visible_bounds_height: 2.5,
          visible_bounds_offset: [0, 0.75, 0],
        },
        bones,
      },
    ],
  };
}
const bone = (name, cubes, pivot = [0, 0, 0], extra = {}) => ({ name, pivot, cubes, ...extra });

// Every device model faces north (-Z); the block rotates it.
const MODELS = {
  ss_security_camera: geometry("geometry.ss_security_camera", 64, 64, [
    bone("camera", [
      cube([-3, 5, 6], [6, 6, 2], "s"), // wall plate
      cube([-1, 7, 3], [2, 2, 3], "k"), // arm
      cube([-3, 6, -5], [6, 5, 8], "G"), // body
      cube([-3.5, 11, -6], [7, 1, 9], "N"), // sun hood
      cube([-2, 7, -6], [4, 3, 1], "K", { north: LENS }), // lens
      cube([1.5, 10, -5.5], [1, 0.5, 0.5], "R"), // recording light
    ]),
  ]),
  ss_hanging_camera: geometry("geometry.ss_hanging_camera", 64, 64, [
    bone("camera", [
      cube([-3, 15, -3], [6, 1, 6], "s"), // ceiling plate
      cube([-1, 12, -1], [2, 3, 2], "k"), // pole
      cube([-3.5, 11, -6], [7, 1, 10], "N"), // hood
      cube([-3, 6, -5], [6, 5, 9], "G"), // body
      cube([-2, 7, -6], [4, 3, 1], "K", { north: LENS }), // lens
      cube([1.5, 10, -5.5], [1, 0.5, 0.5], "R"), // recording light
    ]),
  ]),
  ss_laser_beamer: geometry("geometry.ss_laser_beamer", 64, 64, [
    bone("beamer", [
      cube([-4, 4, 6], [8, 8, 2], "s"), // wall plate
      cube([-3, 5, 1], [6, 6, 5], "k"), // body
      cube([-3.01, 7.5, 1.5], [6.02, 1, 4], "R"), // red stripe
      cube([-1.5, 6.5, -4], [3, 3, 5], "G"), // tube
      cube([-1, 7, -5], [2, 2, 1], "R"), // emitter tip
    ]),
  ]),
  ss_monitor: geometry("geometry.ss_monitor", 64, 64, [
    bone("monitor", [
      cube([-7, 4, 1], [14, 11, 3], "K", { north: SCREEN }), // screen
      cube([-1.5, 1, 2.5], [3, 3, 1.5], "k"), // neck
      cube([-4, 0, 1], [8, 1, 5], "k"), // foot
      cube([-7, 0, -7], [14, 1, 5], "g", { up: KEYS }), // keyboard
    ]),
  ]),
  ss_door_closed: geometry("geometry.ss_door_closed", 16, 16, [
    bone("door", [
      cube([-8, 0, -8], [16, 16, 3], "K", {
        north: [0, 0, 16, 16],
        south: [0, 0, 16, 16],
        east: [0, 0, 3, 16],
        west: [0, 0, 3, 16],
        up: [0, 0, 16, 3],
        down: [0, 0, 16, 3],
      }),
    ]),
  ]),
  ss_door_open: geometry("geometry.ss_door_open", 16, 16, [
    bone("door", [
      cube([-8, 0, -8], [3, 16, 16], "K", {
        west: [0, 0, 16, 16],
        east: [0, 0, 16, 16],
        north: [0, 0, 3, 16],
        south: [0, 0, 3, 16],
        up: [0, 0, 3, 16],
        down: [0, 0, 3, 16],
      }),
    ]),
  ]),
};

const TURRET_MODEL = geometry("geometry.ss_turret", 64, 64, [
  bone("base", [
    cube([-7, 0, -7], [14, 2, 14], "s"),
    cube([-5, 2, -5], [10, 2, 10], "S"),
    cube([-3, 4, -3], [6, 2, 6], "s"),
    cube([-1, 6, -1], [2, 3, 2], "k"),
  ]),
  bone("gun", [
    cube([-3, 9, -5], [6, 4, 10], "k"), // gun body
    cube([-1, 10, -10], [2, 2, 5], "K"), // barrel
    cube([-1, 13, -4], [2, 1, 7], "g"), // slide on top
    cube([-3.01, 10, -2], [6.02, 1, 5], "N"), // navy stripe
    cube([1.5, 11.5, -5.5], [1, 1, 0.5], "R"), // sensor light
  ], [0, 10.5, 0]),
]);

// ---------------------------------------------------------------- pack icon
const PACK_ICON = [
  "bbbbbbbbbbbbbbbb",
  "bbYYYYYYYYYYYYbb",
  "bbYNNNNNNNNNNYbb",
  "bbYNNNNYYNNNNYbb",
  "bbYNNNYYYYNNNYbb",
  "bbYNNYYNNYYNNYbb",
  "bbYNNYNNNNYNNYbb",
  "bbYNNYYYYYYNNYbb",
  "bbYNNYYKKYYNNYbb",
  "bbYNNYYYYYYNNYbb",
  "bbbYNNNNNNNNYbbb",
  "bbbbYNNNNNNYbbbb",
  "bbbbbYNNNNYbbbbb",
  "bbbbbbYNNYbbbbbb",
  "bbbbbbbYYbbbbbbb",
  "bbbbbbbbbbbbbbbb",
];

// ---------------------------------------------------------------- write everything
export function generateAssets() {
  for (const [name, rows] of Object.entries(ICONS)) savePng(join(RP, "textures", "items", `${name}.png`), sprite(rows, name));

  savePng(join(RP, "textures", "blocks", "ss_reinforced_iron_block.png"), reinforced("S", "W", "s", "g"));
  savePng(join(RP, "textures", "blocks", "ss_reinforced_diamond_block.png"), reinforced("D", "L", "d", "s"));
  savePng(join(RP, "textures", "blocks", "ss_door_lower.png"), sprite(DOOR_LOWER, "door lower"));
  savePng(join(RP, "textures", "blocks", "ss_door_upper.png"), sprite(DOOR_UPPER, "door upper"));
  savePng(join(RP, "textures", "blocks", "ss_devices.png"), devicesAtlas());

  savePng(join(RP, "textures", "models", "armor", "ss_security_1.png"), armorLayer1());
  savePng(join(RP, "textures", "models", "armor", "ss_security_2.png"), armorLayer2());

  const dot = new Img(8, 8).art(0, 0, [
    "..WWWW..",
    ".WWWWWW.",
    "WWWWWWWW",
    "WWWWWWWW",
    "WWWWWWWW",
    "WWWWWWWW",
    ".WWWWWW.",
    "..WWWW..",
  ], "laser dot");
  savePng(join(RP, "textures", "particle", "ss_laser.png"), dot);

  for (const [name, model] of Object.entries(MODELS)) saveJson(join(RP, "models", "blocks", `${name}.geo.json`), model);
  saveJson(join(RP, "models", "entity", "ss_turret.geo.json"), TURRET_MODEL);

  const icon = sprite(PACK_ICON, "pack icon").scaled(8);
  savePng(join(BP, "pack_icon.png"), icon);
  savePng(join(RP, "pack_icon.png"), icon);

  writePreviews();
}

// ---------------------------------------------------------------- README preview pictures
// Each preview is one or more pixel-art pictures, blown up 10x on a light background.
function preview(pictures, scale = 10, pad = 16) {
  const big = pictures.map((p) => p.scaled(scale));
  const w = big.reduce((n, p) => n + p.w, 0) + pad * (big.length + 1);
  const h = Math.max(...big.map((p) => p.h)) + pad * 2;
  const img = new Img(w, h).rect(0, 0, w, h, "Q");
  let x = pad;
  for (const p of big) {
    img.blit(p, x, pad + Math.floor((h - pad * 2 - p.h) / 2));
    x += p.w + pad;
  }
  return img;
}

function writePreviews() {
  const icon = (name) => sprite(ICONS[name], name);
  const door = new Img(16, 32).art(0, 0, DOOR_UPPER, "door upper").art(0, 16, DOOR_LOWER, "door lower");
  const PREVIEWS = {
    security_camera: [icon("ss_icon_security_camera")],
    hanging_camera: [icon("ss_icon_hanging_camera")],
    monitor: [icon("ss_icon_monitor")],
    laser_beamer: [icon("ss_icon_laser_beamer")],
    arrow_turret: [icon("ss_arrow_turret")],
    keypad_door: [door],
    reinforced_iron_block: [reinforced("S", "W", "s", "g")],
    reinforced_diamond_block: [reinforced("D", "L", "d", "s")],
    security_uniform: ["ss_security_cap", "ss_security_shirt", "ss_security_pants", "ss_security_boots"].map(icon),
    security_guide: [icon("ss_security_guide")],
  };
  for (const [name, pictures] of Object.entries(PREVIEWS)) {
    const scale = name === "keypad_door" ? 6 : name === "security_uniform" ? 8 : 10;
    savePng(join(ROOT, "docs", "previews", `${name}.png`), preview(pictures, scale));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  generateAssets();
  console.log("Assets generated.");
}
