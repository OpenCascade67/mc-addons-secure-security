// Writes the crafting recipes into the behavior pack.
// Each pattern row is one row of the crafting table; a space means "leave this slot empty".

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "packs", "SecureSecurity_BP", "recipes");

export const RECIPES = [
  { result: "ss:security_camera", pattern: ["GOI"], key: { G: "glass", O: "observer", I: "iron_ingot" } },
  { result: "ss:hanging_camera", pattern: ["III", "GOG"], key: { I: "iron_ingot", G: "glass", O: "observer" } },
  { result: "ss:monitor", pattern: ["GGG", "GRG", "III"], key: { G: "glass", R: "redstone", I: "iron_ingot" } },
  { result: "ss:arrow_turret", pattern: [" D ", " R ", "S S"], key: { D: "dispenser", R: "redstone", S: "stick" } },
  { result: "ss:laser_beamer", pattern: ["I ", "RD", "I "], key: { I: "iron_ingot", R: "redstone", D: "dispenser" } },
  { result: "ss:reinforced_iron_block", pattern: [" B ", "B B", " B "], key: { B: "iron_block" } },
  { result: "ss:reinforced_diamond_block", pattern: [" B ", "B B", " B "], key: { B: "diamond_block" } },
  { result: "ss:keypad_door_item", pattern: ["II", "BR", "II"], key: { I: "iron_ingot", B: "stone_button", R: "redstone" } },
  { result: "ss:security_cap", pattern: ["DDD", "DBD"], key: { D: "diamond", B: "blue_dye" } },
  { result: "ss:security_shirt", pattern: ["DBD", "DDD", "DDD"], key: { D: "diamond", B: "blue_dye" } },
  { result: "ss:security_pants", pattern: ["DDD", "DBD", "D D"], key: { D: "diamond", B: "blue_dye" } },
  { result: "ss:security_boots", pattern: ["DBD", "D D"], key: { D: "diamond", B: "blue_dye" } },
  { result: "ss:security_guide", shapeless: ["book", "blue_dye"] },
];

const mc = (id) => ({ item: `minecraft:${id}` });

export function writeRecipes() {
  mkdirSync(OUT, { recursive: true });
  for (const r of RECIPES) {
    const name = r.result.split(":")[1];
    const common = {
      description: { identifier: `ss:${name}_recipe` },
      tags: ["crafting_table"],
      unlock: [{ context: "AlwaysUnlocked" }],
      result: { item: r.result, count: 1 },
    };
    const body = r.shapeless
      ? { "minecraft:recipe_shapeless": { ...common, ingredients: r.shapeless.map(mc) } }
      : {
          "minecraft:recipe_shaped": {
            ...common,
            pattern: r.pattern,
            key: Object.fromEntries(Object.entries(r.key).map(([k, v]) => [k, mc(v)])),
          },
        };
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify({ format_version: "1.20.10", ...body }, null, 2) + "\n");
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeRecipes();
  console.log(`Wrote ${RECIPES.length} recipes.`);
}
