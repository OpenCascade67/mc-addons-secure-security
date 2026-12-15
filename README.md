# Secure Security

A Minecraft Bedrock add-on by **BLOCK Master**: security cameras, monitors, laser beamers, an arrow turret, keypad doors, reinforced blocks and a navy security uniform.

## Install on iPad

1. On the iPad, open Safari, sign in to GitHub (this repo is private), and go to
   `https://github.com/OpenCascade67/mc-addons-secure-security/blob/main/dist/SecureSecurity.mcaddon`.
   Tap **View raw** (or the download button) and choose **Download**. AirDrop or iCloud Drive work too.
2. Open the **Files** app → **Downloads**, tap `SecureSecurity.mcaddon` (or share it to **Minecraft**). Minecraft opens and imports both packs.
3. Create or edit a world → **Behavior Packs** → activate **Secure Security** (the resource pack is added automatically).
4. Play. You get the **Secure Security Guide** the first time you join; use it to see every recipe.

If something doesn't work, turn on **Settings → Creator → Content Log GUI**, reproduce it, and send a screenshot of the log.

## What's inside

| Thing | Recipe (crafting table, row by row, `-` = empty) | What it does |
|---|---|---|
| Security Camera | `- - -` / `Glass Observer Iron` / `- - -` | Goes on the side of a block. Connect to a Monitor and look through it. |
| Hanging Camera | `Iron Iron Iron` / `Glass Observer Glass` | Goes under a block (ceiling). Faces you when placed. |
| Monitor | `Glass Glass Glass` / `Glass Redstone Glass` / `Iron Iron Iron` | Tap → camera list. **New camera** → the next camera you place is added. Pick a camera to watch it, look around to turn it, **sneak** to rename / go back. |
| Laser Beamer | `Iron - -` / `Redstone Dispenser -` / `Iron - -` | Two facing each other (≤ 30 blocks, straight line) make a laser that hurts anyone, you too, 2.5 hearts/s. Redstone power next to either beamer turns it off. |
| Arrow Turret | `- Dispenser -` / `- Redstone -` / `Stick - Stick` | Turns and shoots unlimited arrows at hostile mobs within 20 blocks it can see. Hit it once to pick it up. |
| Keypad Door | `Iron Iron` / `Stone Button Redstone` / `Iron Iron` | First 6-digit code typed becomes its code. Opens for 5 s with the right code. Sneak + tap to change the code. |
| Reinforced Iron Block | 4 Iron Blocks in a plus shape, empty middle | Between iron and netherite in strength; survives most explosions. |
| Reinforced Diamond Block | 4 Diamond Blocks in a plus shape, empty middle | As strong as a netherite block. |
| Security Cap / Shirt / Pants / Boots | Diamond armor shapes with Blue Dye in the empty middle slot | Same protection as diamond armor. |
| Secure Security Guide | Book + Blue Dye (shapeless) | Recipes and how-to for everything. |

## For developers

- `packs/SecureSecurity_BP` — behavior pack (blocks, items, entity, recipes, scripts in `scripts/`).
- `packs/SecureSecurity_RP` — resource pack (textures, models, armor, turret visuals, laser particle).
- `tools/generate-assets.mjs` — all pixel art (as text grids) and 3D models. Edit here, not the PNGs.
- `tools/recipes.mjs` — all crafting recipes.
- `node tools/build.mjs` — regenerates assets and recipes, checks JSON, writes `dist/SecureSecurity.mcaddon`. Commit the rebuilt file so the iPad gets the latest version.

Uses Script API `@minecraft/server` 2.0.0 and `@minecraft/server-ui` 2.0.0 (stable, no experiments needed on current Minecraft).
