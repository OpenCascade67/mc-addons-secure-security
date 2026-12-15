// Small helpers shared by every feature.
import { system, world } from "@minecraft/server";
import { FormCancelationReason } from "@minecraft/server-ui";

// Direction a block faces -> step on the X/Z axis and the camera yaw that looks that way.
export const DIRS = {
  north: { x: 0, z: -1, yaw: 180 },
  south: { x: 0, z: 1, yaw: 0 },
  east: { x: 1, z: 0, yaw: -90 },
  west: { x: -1, z: 0, yaw: 90 },
};
export const OPPOSITE = { north: "south", south: "north", east: "west", west: "east" };

// "minecraft:overworld|10,64,-3"
export function blockKey(dimensionId, loc) {
  return `${dimensionId}|${Math.floor(loc.x)},${Math.floor(loc.y)},${Math.floor(loc.z)}`;
}
export function parseBlockKey(key) {
  const [dim, xyz] = key.split("|");
  const [x, y, z] = xyz.split(",").map(Number);
  return { dim, x, y, z };
}

export function readJSON(id, fallback) {
  const value = world.getDynamicProperty(id);
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
export function writeJSON(id, value) {
  world.setDynamicProperty(id, value === undefined ? undefined : JSON.stringify(value));
}

export function wait(ticks) {
  return new Promise((resolve) => system.runTimeout(resolve, ticks));
}

export function isAlive(entity) {
  try {
    if (!entity) return false;
    const v = entity.isValid;
    return typeof v === "function" ? entity.isValid() : !!v;
  } catch {
    return false;
  }
}

// Shows a form, retrying for a moment if the player is still busy with another screen.
export async function showForm(form, player) {
  for (let i = 0; i < 20; i++) {
    if (!isAlive(player)) return undefined;
    const response = await form.show(player);
    if (response.canceled && response.cancelationReason === FormCancelationReason.UserBusy) {
      await wait(5);
      continue;
    }
    return response;
  }
  return undefined;
}

export function getBlockSafe(dimension, loc) {
  try {
    return dimension.getBlock(loc);
  } catch {
    return undefined;
  }
}

export function onWorldReady(fn) {
  if (world.afterEvents.worldLoad) world.afterEvents.worldLoad.subscribe(() => fn());
  else system.run(fn);
}

export const wrap180 = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function actionBar(player, text) {
  system.run(() => {
    if (isAlive(player)) player.onScreenDisplay.setActionBar(text);
  });
}
