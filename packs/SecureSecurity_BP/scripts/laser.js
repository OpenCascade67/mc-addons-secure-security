// Laser Beamer: two beamers facing each other (up to 30 blocks apart, in a straight line)
// make a laser between them. The laser hurts anything that touches it — you too —
// by 2.5 hearts (5 health) per second. Any redstone power next to either beamer turns it off.
import * as mc from "@minecraft/server";
import { DIRS, OPPOSITE, getBlockSafe } from "./util.js";

const { system } = mc;

const LASER = "ss:laser_beamer";
const MAX_GAP = 30;
const DAMAGE = 2.5; // every 10 ticks = 5 health (2.5 hearts) per second
const DAMAGE_EVERY = 10;
const SKIP_TYPES = ["minecraft:item", "minecraft:xp_orb", "minecraft:arrow", "ss:turret"];
const lastDamage = new Map();

function power(block) {
  try {
    return block?.getRedstonePower?.() ?? 0;
  } catch {
    return 0;
  }
}

function isPowered(block) {
  if (power(block) > 0) return true;
  for (const side of ["north", "south", "east", "west", "above", "below"]) {
    let n;
    try {
      n = block[side]();
    } catch {
      continue;
    }
    if (power(n) > 0) return true;
  }
  return false;
}

export const laserComponent = {
  onTick(event) {
    const block = event.block;
    const facing = block.permutation.getState("minecraft:block_face");
    // Only the beamer facing east or south runs the beam, so each pair is handled once.
    if (facing !== "east" && facing !== "south") return;
    const d = DIRS[facing];
    const dimension = event.dimension;
    const { x, y, z } = block.location;

    let gap = 0;
    let partner;
    for (let i = 1; i <= MAX_GAP + 1; i++) {
      const b = getBlockSafe(dimension, { x: x + d.x * i, y, z: z + d.z * i });
      if (!b) return;
      if (b.typeId === LASER) {
        if (b.permutation.getState("minecraft:block_face") === OPPOSITE[facing]) {
          partner = b;
          gap = i - 1;
        }
        break;
      }
      if (!(b.isAir || b.isLiquid)) return; // something is blocking the beam
    }
    if (!partner || gap < 1) return;
    if (isPowered(block) || isPowered(partner)) return;

    // Draw the beam from one emitter tip to the other.
    const beamY = y + 0.5;
    const start = 0.35; // tip of this beamer (measured from its centre)
    const end = gap + 1 - 0.35; // tip of the other one
    for (let t = start; t <= end; t += 0.25) {
      const loc = { x: x + 0.5 + d.x * t, y: beamY, z: z + 0.5 + d.z * t };
      try {
        dimension.spawnParticle("ss:laser", loc);
      } catch {}
    }

    // Hurt whatever is touching the beam.
    const key = `${dimension.id}|${x},${y},${z}`;
    const now = system.currentTick;
    if (now - (lastDamage.get(key) ?? -999) < DAMAGE_EVERY) return;
    lastDamage.set(key, now);

    const alongX = d.x !== 0;
    const location = alongX ? { x: x + 1, y: y - 1.5, z: z - 0.3 } : { x: x - 0.3, y: y - 1.5, z: z + 1 };
    const volume = alongX ? { x: gap, y: 2.1, z: 1.6 } : { x: 1.6, y: 2.1, z: gap };
    let entities = [];
    try {
      entities = dimension.getEntities({ location, volume, excludeTypes: SKIP_TYPES });
    } catch {
      return;
    }
    for (const e of entities) {
      try {
        if (!e.getComponent("minecraft:health")) continue;
        const feet = e.location.y;
        const head = e.getHeadLocation().y + 0.2;
        if (feet > beamY || head < beamY) continue; // passes under or over the beam
        e.applyDamage(DAMAGE, { cause: mc.EntityDamageCause.magic });
      } catch {}
    }
  },
};
