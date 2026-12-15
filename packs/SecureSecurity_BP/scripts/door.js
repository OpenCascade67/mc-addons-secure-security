// Keypad Door: a 2-block-tall door that opens only with its 6-digit code.
// - The first code typed in becomes the door's code.
// - The right code opens it for 5 seconds; a wrong code keeps it locked.
// - Sneak + tap to change the code (needs the old code).
import { system, world } from "@minecraft/server";
import { ModalFormData } from "@minecraft/server-ui";
import { actionBar, blockKey, getBlockSafe, onWorldReady, parseBlockKey, readJSON, showForm, writeJSON } from "./util.js";

const DOOR = "ss:keypad_door";
const OPEN_TICKS = 100; // 5 seconds
const closeTimers = new Map();

const codeId = (dimensionId, loc) => "ss:door|" + blockKey(dimensionId, loc);
const isDoor = (block) => block?.typeId === DOOR;

function cleanCode(value) {
  const code = String(value ?? "").replace(/\s/g, "");
  return /^\d{6}$/.test(code) ? code : undefined;
}

export const keypadDoorComponent = {
  beforeOnPlayerPlace(event) {
    const above = event.block.above();
    if (!above || !above.isAir) {
      event.cancel = true;
      if (event.player) actionBar(event.player, "§cA Keypad Door needs 2 blocks of space.");
    }
  },

  onPlace(event) {
    if (event.block.permutation.getState("ss:upper")) return;
    const dimension = event.dimension;
    const loc = { ...event.block.location };
    system.run(() => {
      const lower = getBlockSafe(dimension, loc);
      if (!isDoor(lower) || lower.permutation.getState("ss:upper")) return;
      const above = lower.above();
      if (above && above.isAir) above.setPermutation(lower.permutation.withState("ss:upper", true));
    });
  },

  onPlayerInteract(event) {
    const player = event.player;
    if (!player) return;
    let block = event.block;
    if (block.permutation.getState("ss:upper")) block = block.below();
    if (!isDoor(block)) return;
    useKeypad(player, event.dimension, { ...block.location }, player.isSneaking).catch((e) => console.warn(`[Keypad Door] ${e}`));
  },
};

async function useKeypad(player, dimension, loc, sneaking) {
  const id = codeId(dimension.id, loc);
  const saved = world.getDynamicProperty(id);

  // No code yet: the first code typed in becomes the door's code.
  if (typeof saved !== "string") {
    const form = new ModalFormData()
      .title("Keypad Door")
      .textField("This door has no code yet.\nType a §l6-digit§r code. It will open this door from now on.", "123456")
      .submitButton("Set code");
    const res = await showForm(form, player);
    if (!res || res.canceled) return;
    const code = cleanCode(res.formValues?.[0]);
    if (!code) return badFormat(player);
    world.setDynamicProperty(id, code);
    player.sendMessage("§a[Keypad Door] Code saved. Don't forget it!");
    openDoor(dimension, loc);
    return;
  }

  // Sneak + tap: change the code.
  if (sneaking) {
    const form = new ModalFormData()
      .title("Change Code")
      .textField("Old code", "6 digits")
      .textField("New code", "6 digits")
      .submitButton("Change code");
    const res = await showForm(form, player);
    if (!res || res.canceled) return;
    if (String(res.formValues?.[0] ?? "").replace(/\s/g, "") !== saved) return wrongCode(player);
    const code = cleanCode(res.formValues?.[1]);
    if (!code) return badFormat(player);
    world.setDynamicProperty(id, code);
    player.sendMessage("§a[Keypad Door] New code saved.");
    player.playSound("random.orb");
    return;
  }

  // Normal tap: type the code to open.
  const form = new ModalFormData().title("Keypad Door").textField("Enter the 6-digit code", "######").submitButton("Open");
  const res = await showForm(form, player);
  if (!res || res.canceled) return;
  const entered = String(res.formValues?.[0] ?? "").replace(/\s/g, "");
  if (entered === world.getDynamicProperty(id)) openDoor(dimension, loc);
  else wrongCode(player);
}

function badFormat(player) {
  player.sendMessage("§c[Keypad Door] The code must be exactly 6 numbers, like 482915.");
  player.playSound("note.bass");
}
function wrongCode(player) {
  player.sendMessage("§c[Keypad Door] Wrong code. The door stays locked.");
  player.playSound("note.bass");
}

function setOpen(dimension, loc, open) {
  const lower = getBlockSafe(dimension, loc);
  if (!isDoor(lower)) return false;
  lower.setPermutation(lower.permutation.withState("ss:open", open));
  const upper = lower.above();
  if (isDoor(upper)) upper.setPermutation(upper.permutation.withState("ss:open", open));
  dimension.playSound(open ? "random.door_open" : "random.door_close", { x: loc.x + 0.5, y: loc.y + 1, z: loc.z + 0.5 });
  return true;
}

function openDoor(dimension, loc) {
  const id = codeId(dimension.id, loc);
  if (!setOpen(dimension, loc, true)) return;
  rememberOpen(id, true);
  const old = closeTimers.get(id);
  if (old !== undefined) system.clearRun(old);
  closeTimers.set(
    id,
    system.runTimeout(() => {
      closeTimers.delete(id);
      setOpen(dimension, loc, false);
      rememberOpen(id, false);
    }, OPEN_TICKS)
  );
}

export function initDoors() {
  // Breaking either half removes the other half and forgets the code.
  world.afterEvents.playerBreakBlock.subscribe((event) => {
    const perm = event.brokenBlockPermutation;
    if (perm.type.id !== DOOR) return;
    const upper = perm.getState("ss:upper");
    const loc = event.block.location;
    const other = upper ? event.block.below() : event.block.above();
    if (isDoor(other)) other.setType("minecraft:air");
    const lowerLoc = { x: loc.x, y: upper ? loc.y - 1 : loc.y, z: loc.z };
    world.setDynamicProperty(codeId(event.dimension.id, lowerLoc), undefined);
  });

  // If the world was closed while a door was open, close it again on load.
  onWorldReady(() => {
    for (const id of readJSON(OPEN_LIST, [])) {
      const p = parseBlockKey(id.slice("ss:door|".length));
      const tryClose = (attempt) => {
        try {
          const dimension = world.getDimension(p.dim);
          if (getBlockSafe(dimension, p)) return setOpen(dimension, p, false);
        } catch {}
        if (attempt < 30) system.runTimeout(() => tryClose(attempt + 1), 20);
      };
      tryClose(0);
    }
    writeJSON(OPEN_LIST, []);
  });
}

const OPEN_LIST = "ss:open_doors";
function rememberOpen(id, open) {
  const list = new Set(readJSON(OPEN_LIST, []));
  if (open) list.add(id);
  else list.delete(id);
  writeJSON(OPEN_LIST, [...list]);
}
