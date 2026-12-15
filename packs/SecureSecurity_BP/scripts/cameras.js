// Security Camera, Hanging Camera and Monitor.
// - Tap a Monitor to see its camera list.
// - "New camera" -> the next camera you place is added to that monitor.
// - Pick a camera to look through it. Look around (joystick / swipe) to turn the camera.
// - Sneak while watching to open "Edit name"; pressing the arrow saves and goes back to the list.
import * as mc from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import {
  DIRS,
  OPPOSITE,
  actionBar,
  blockKey,
  clamp,
  getBlockSafe,
  isAlive,
  onWorldReady,
  parseBlockKey,
  readJSON,
  showForm,
  wrap180,
  writeJSON,
} from "./util.js";

const { system, world } = mc;

const MONITOR = "ss:monitor";
const SECURITY_CAMERA = "ss:security_camera";
const HANGING_CAMERA = "ss:hanging_camera";
const CAMERA_TYPES = new Set([SECURITY_CAMERA, HANGING_CAMERA]);
const MON_PREFIX = "ss:mon|";
const ICON_CAMERA = "textures/items/ss_icon_security_camera";
const ICON_HANGING = "textures/items/ss_icon_hanging_camera";

const pendingLinks = new Map(); // player id -> monitor property id
const viewers = new Map(); // player id -> camera view state

const monitorId = (dimensionId, loc) => MON_PREFIX + blockKey(dimensionId, loc);
const loadCams = (id) => readJSON(id, []);
const saveCams = (id, cams) => writeJSON(id, cams);

function cameraInfo(block) {
  const hanging = block.typeId === HANGING_CAMERA;
  const state = hanging ? OPPOSITE[block.permutation.getState("minecraft:cardinal_direction")] : block.permutation.getState("minecraft:block_face");
  return { facing: DIRS[state] ? state : "south", hanging };
}

function nextName(cams) {
  const used = new Set(cams.map((c) => c.name));
  let n = 1;
  while (used.has(`Camera ${n}`)) n++;
  return `Camera ${n}`;
}

function removeCameraEverywhere(k) {
  for (const id of world.getDynamicPropertyIds()) {
    if (!id.startsWith(MON_PREFIX)) continue;
    const cams = loadCams(id);
    const kept = cams.filter((c) => c.k !== k);
    if (kept.length !== cams.length) saveCams(id, kept);
  }
}

// ---------------------------------------------------------------- monitor menus
export const monitorComponent = {
  onPlayerInteract(event) {
    const player = event.player;
    if (!player || viewers.has(player.id)) return;
    openMonitor(player, monitorId(event.dimension.id, event.block.location)).catch((e) => console.warn(`[Monitor] ${e}`));
  },
};

async function openMonitor(player, monId) {
  const m = parseBlockKey(monId.slice(MON_PREFIX.length));
  if (getBlockSafe(world.getDimension(m.dim), m)?.typeId !== MONITOR) return;

  const cams = loadCams(monId);
  const form = new ActionFormData()
    .title("Monitor")
    .body(cams.length ? "Pick a camera to look through it." : "No cameras yet.\nPress §lNew camera§r, then place a camera.");
  for (const cam of cams) form.button(cam.name, cam.hanging ? ICON_HANGING : ICON_CAMERA);
  form.button("§2+ New camera");

  const res = await showForm(form, player);
  if (!res || res.canceled || res.selection === undefined) return;
  if (res.selection === cams.length) return newCamera(player, monId);
  const cam = cams[res.selection];
  if (cam) startView(player, monId, cam);
}

async function newCamera(player, monId) {
  const form = new ActionFormData()
    .title("New camera")
    .body("The next camera you place will be added.\nPress OK when you're done reading.")
    .button("OK");
  const res = await showForm(form, player);
  if (!res || res.canceled) return;
  pendingLinks.set(player.id, monId);
  actionBar(player, "§ePlace a Security Camera or Hanging Camera to add it");
}

// ---------------------------------------------------------------- camera view
function lockMovement(player, locked) {
  const perms = player.inputPermissions;
  const cats = mc.InputPermissionCategory;
  if (!perms?.setPermissionCategory || !cats) return;
  for (const cat of [cats.LateralMovement, cats.Jump]) {
    if (cat === undefined) continue;
    try {
      perms.setPermissionCategory(cat, !locked);
    } catch {}
  }
}

function applyCamera(player, v) {
  player.camera.setCamera("minecraft:free", { location: v.location, rotation: { x: v.pitch, y: v.yaw } });
}

function startView(player, monId, cam) {
  const p = parseBlockKey(cam.k);
  if (p.dim !== player.dimension.id) {
    player.sendMessage("§cThat camera is in another dimension.");
    return;
  }
  const block = getBlockSafe(player.dimension, p);
  if (block && !CAMERA_TYPES.has(block.typeId)) {
    removeCameraEverywhere(cam.k);
    player.sendMessage(`§c${cam.name} is gone, so it was taken off the list.`);
    return;
  }
  const info = block ? cameraInfo(block) : { facing: cam.facing, hanging: cam.hanging };
  const d = DIRS[info.facing] ?? DIRS.south;
  const rot = player.getRotation();
  const v = {
    monId,
    k: cam.k,
    name: cam.name,
    location: { x: p.x + 0.5 + d.x * 0.45, y: p.y + 0.53, z: p.z + 0.5 + d.z * 0.45 },
    baseYaw: d.yaw,
    yaw: d.yaw,
    pitch: info.hanging ? 30 : 15,
    limit: info.hanging ? 0 : 85, // wall cameras can't turn round to look into the wall
    prevYaw: rot.y,
    prevPitch: rot.x,
    anchor: { ...player.location },
    lastSneak: player.isSneaking,
    busy: false,
    hud: 0,
  };
  viewers.set(player.id, v);
  lockMovement(player, true);
  applyCamera(player, v);
}

function stopView(player) {
  viewers.delete(player.id);
  try {
    player.camera.clear();
  } catch {}
  lockMovement(player, false);
}

function updateView(player, v) {
  const rot = player.getRotation();
  v.yaw += wrap180(rot.y - v.prevYaw);
  v.pitch = clamp(v.pitch + (rot.x - v.prevPitch), -85, 85);
  v.prevYaw = rot.y;
  v.prevPitch = rot.x;
  if (v.limit) v.yaw = v.baseYaw + clamp(wrap180(v.yaw - v.baseYaw), -v.limit, v.limit);
  applyCamera(player, v);

  // Keep the player standing at the monitor while they watch.
  const l = player.location;
  const a = v.anchor;
  if ((l.x - a.x) ** 2 + (l.z - a.z) ** 2 > 0.09 || Math.abs(l.y - a.y) > 0.6) {
    player.teleport(a, { keepVelocity: false });
  }

  if (--v.hud <= 0) {
    v.hud = 20;
    player.onScreenDisplay.setActionBar(`§b${v.name}§r  |  Look around to turn the camera  |  Sneak: edit name / go back`);
  }

  const sneaking = player.isSneaking;
  if (sneaking && !v.lastSneak) cameraMenu(player, v).catch((e) => console.warn(`[Camera] ${e}`));
  v.lastSneak = sneaking;
}

async function cameraMenu(player, v) {
  v.busy = true;
  const form = new ModalFormData()
    .title(v.name)
    .textField("Edit name", "Camera name", { defaultValue: v.name })
    .submitButton("→");
  const res = await showForm(form, player);
  if (!isAlive(player) || viewers.get(player.id) !== v) return;

  if (!res || res.canceled) {
    // Closed with X: keep watching this camera.
    const rot = player.getRotation();
    v.prevYaw = rot.y;
    v.prevPitch = rot.x;
    v.lastSneak = player.isSneaking;
    v.busy = false;
    return;
  }

  // Arrow pressed: save the name and go back to the camera list.
  const name = String(res.formValues?.[0] ?? "").trim().slice(0, 32);
  if (name && name !== v.name) {
    const cams = loadCams(v.monId);
    const cam = cams.find((c) => c.k === v.k);
    if (cam) {
      cam.name = name;
      saveCams(v.monId, cams);
    }
  }
  stopView(player);
  await openMonitor(player, v.monId);
}

// ---------------------------------------------------------------- events
export function initCameras() {
  world.afterEvents.playerPlaceBlock.subscribe((event) => {
    const block = event.block;
    if (!CAMERA_TYPES.has(block.typeId)) return;
    const player = event.player;
    const monId = pendingLinks.get(player.id);
    if (!monId) {
      player.sendMessage("§7Tip: tap a Monitor and press New camera to connect a camera to it.");
      return;
    }
    pendingLinks.delete(player.id);
    const cams = loadCams(monId);
    const info = cameraInfo(block);
    const name = nextName(cams);
    cams.push({ k: blockKey(block.dimension.id, block.location), name, facing: info.facing, hanging: info.hanging });
    saveCams(monId, cams);
    player.sendMessage(`§a${name} is now connected to the monitor.`);
    player.playSound("random.orb");
  });

  world.afterEvents.playerBreakBlock.subscribe((event) => {
    const type = event.brokenBlockPermutation.type.id;
    const k = blockKey(event.block.dimension.id, event.block.location);
    if (CAMERA_TYPES.has(type)) {
      removeCameraEverywhere(k);
      for (const p of world.getAllPlayers()) {
        if (viewers.get(p.id)?.k === k) {
          stopView(p);
          p.sendMessage("§cThe camera you were watching was broken.");
        }
      }
    } else if (type === MONITOR) {
      world.setDynamicProperty(MON_PREFIX + k, undefined);
      for (const [pid, mid] of pendingLinks) if (mid === MON_PREFIX + k) pendingLinks.delete(pid);
    }
  });

  world.afterEvents.playerLeave.subscribe((event) => {
    viewers.delete(event.playerId);
    pendingLinks.delete(event.playerId);
  });

  // Coming back into the world (or respawning) always gives you your normal view back.
  world.afterEvents.playerSpawn.subscribe((event) => stopView(event.player));

  onWorldReady(() => {
    system.runInterval(() => {
      if (!viewers.size) return;
      for (const player of world.getAllPlayers()) {
        const v = viewers.get(player.id);
        if (!v || v.busy) continue;
        try {
          updateView(player, v);
        } catch (e) {
          console.warn(`[Camera] ${e}`);
          stopView(player);
        }
      }
    }, 1);
  });
}
