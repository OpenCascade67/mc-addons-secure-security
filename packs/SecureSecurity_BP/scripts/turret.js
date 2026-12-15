// Arrow Turret: aims at the nearest hostile mob within 20 blocks that it can see,
// and shoots it with arrows (unlimited). It never targets players, pets, villagers or animals.
// Hit the turret once to pick it back up.
import * as mc from "@minecraft/server";
import { isAlive, onWorldReady } from "./util.js";

const { system, world } = mc;

const TURRET = "ss:turret";
const ITEM = "ss:arrow_turret";
const RANGE = 20;
const FIRE_EVERY = 20; // ticks between shots (1 per second)
const ARROW_SPEED = 2.4; // blocks per tick
const NEUTRAL = new Set(["minecraft:enderman", "minecraft:zombie_pigman", "minecraft:piglin"]);
const DIMENSIONS = ["minecraft:overworld", "minecraft:nether", "minecraft:the_end"];

const lastShot = new Map();
const turretArrows = new Set();

function findTarget(turret, dimension, eye) {
  let mobs;
  try {
    mobs = dimension.getEntities({ location: eye, maxDistance: RANGE, families: ["monster"], closest: 16 });
  } catch {
    return undefined;
  }
  for (const mob of mobs) {
    if (NEUTRAL.has(mob.typeId) || !isAlive(mob)) continue;
    const head = mob.getHeadLocation();
    const aim = { x: mob.location.x, y: (mob.location.y + head.y) / 2, z: mob.location.z };
    const dx = aim.x - eye.x;
    const dy = aim.y - eye.y;
    const dz = aim.z - eye.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.5) continue;
    // Don't shoot through walls.
    try {
      const hit = dimension.getBlockFromRay(eye, { x: dx / dist, y: dy / dist, z: dz / dist }, {
        maxDistance: dist,
        includeLiquidBlocks: false,
        includePassableBlocks: false,
      });
      if (hit) continue;
    } catch {}
    return { mob, dx, dy, dz, dist };
  }
  return undefined;
}

function shoot(turret, dimension, eye, t) {
  // Aim a little high so the arrow's drop still hits.
  const flightTicks = t.dist / ARROW_SPEED;
  const drop = 0.5 * 0.05 * flightTicks * flightTicks;
  const vx = t.dx;
  const vy = t.dy + drop;
  const vz = t.dz;
  const len = Math.hypot(vx, vy, vz);
  const dir = { x: vx / len, y: vy / len, z: vz / len };
  const velocity = { x: dir.x * ARROW_SPEED, y: dir.y * ARROW_SPEED, z: dir.z * ARROW_SPEED };
  const spawnAt = { x: eye.x + dir.x * 0.9, y: eye.y + dir.y * 0.9, z: eye.z + dir.z * 0.9 };

  const arrow = dimension.spawnEntity("minecraft:arrow", spawnAt);
  const projectile = arrow.getComponent("minecraft:projectile");
  if (projectile && typeof projectile.shoot === "function") {
    try {
      projectile.owner = turret;
    } catch {}
    projectile.shoot(velocity);
  } else {
    arrow.applyImpulse(velocity);
  }
  turretArrows.add(arrow.id);
  system.runTimeout(() => {
    turretArrows.delete(arrow.id);
    if (isAlive(arrow)) arrow.remove();
  }, 100);
  dimension.playSound("random.bow", eye);
}

function updateTurret(turret, dimension) {
  const eye = { x: turret.location.x, y: turret.location.y + 0.7, z: turret.location.z };
  const t = findTarget(turret, dimension, eye);
  if (!t) return;
  const yaw = (Math.atan2(-t.dx, t.dz) * 180) / Math.PI;
  const pitch = (-Math.atan2(t.dy, Math.hypot(t.dx, t.dz)) * 180) / Math.PI;
  turret.setRotation({ x: pitch, y: yaw });

  const now = system.currentTick;
  if (now - (lastShot.get(turret.id) ?? -999) >= FIRE_EVERY) {
    lastShot.set(turret.id, now);
    shoot(turret, dimension, eye, t);
  }
}

function removeTurretArrow(projectile) {
  if (!projectile || !turretArrows.has(projectile.id)) return;
  turretArrows.delete(projectile.id);
  system.run(() => {
    if (isAlive(projectile)) projectile.remove();
  });
}

export function initTurrets() {
  // Snap a newly placed turret to the middle of its block.
  world.afterEvents.entitySpawn.subscribe((event) => {
    const e = event.entity;
    if (!isAlive(e) || e.typeId !== TURRET) return;
    const l = e.location;
    e.teleport({ x: Math.floor(l.x) + 0.5, y: Math.floor(l.y + 0.05), z: Math.floor(l.z) + 0.5 });
  });

  // One hit from a player picks the turret back up.
  world.afterEvents.entityHitEntity.subscribe((event) => {
    const turret = event.hitEntity;
    const player = event.damagingEntity;
    if (turret?.typeId !== TURRET || player?.typeId !== "minecraft:player") return;
    const loc = { ...turret.location };
    const dimension = turret.dimension;
    turret.remove();
    let creative = false;
    try {
      creative = player.getGameMode() === mc.GameMode.Creative || String(player.getGameMode()).toLowerCase() === "creative";
    } catch {}
    if (!creative) dimension.spawnItem(new mc.ItemStack(ITEM, 1), { x: loc.x, y: loc.y + 0.5, z: loc.z });
    dimension.playSound("random.break", loc);
  });

  // Turret arrows disappear when they land, so they can't be collected or pile up.
  world.afterEvents.projectileHitBlock.subscribe((event) => removeTurretArrow(event.projectile));
  world.afterEvents.projectileHitEntity.subscribe((event) => removeTurretArrow(event.projectile));

  onWorldReady(() => {
    system.runInterval(() => {
      for (const id of DIMENSIONS) {
        let turrets;
        try {
          const dimension = world.getDimension(id);
          turrets = dimension.getEntities({ type: TURRET });
          for (const turret of turrets) {
            try {
              updateTurret(turret, dimension);
            } catch (e) {
              console.warn(`[Turret] ${e}`);
            }
          }
        } catch {}
      }
    }, 4);
  });
}
