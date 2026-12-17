# Secure Security — Minecraft Bedrock Addon

A Minecraft Bedrock addon by **BLOCK Master**, built from hand-drawn designs: security cameras,
a monitor to watch them on, laser beamers, an arrow turret, keypad doors, reinforced blocks and a
navy security uniform.

## Download

**[⬇ Download SecureSecurity.mcaddon](https://github.com/OpenCascade67/mc-addons-secure-security/raw/main/dist/SecureSecurity.mcaddon)**

1. Open the downloaded `SecureSecurity.mcaddon` file. Minecraft starts and imports both packs.
   On iPad: Safari → download → **Files** app → **Downloads** → tap the file.
   The repo is private, so sign in to GitHub first.
2. Create or edit a world. Under **Behavior Packs**, turn on **Secure Security**.
   The resource pack is added with it.
3. Needs Minecraft Bedrock 1.21.90 or newer. You get the **Secure Security Guide** book the
   first time you join; it shows every recipe and how each item works.

## What's inside

| | Item | What it does |
|---|---|---|
| ![Security Camera](docs/previews/security_camera.png) | **Security Camera**<br>Goes on the side of a block | Connect it to a Monitor, then look through it and turn it to look around. |
| ![Hanging Camera](docs/previews/hanging_camera.png) | **Hanging Camera**<br>Goes under a block | Hangs from the ceiling and faces you when placed. Connect it to a Monitor; it can look all the way around. |
| ![Monitor](docs/previews/monitor.png) | **Monitor**<br>1 block | Tap it to see its camera list, add new cameras and watch any of them (see below). |
| ![Laser Beamer](docs/previews/laser_beamer.png) | **Laser Beamer**<br>Goes on the side of a block | Two beamers facing each other, up to 30 blocks apart, make a laser. It hurts anyone who touches it (2.5 hearts a second), **even you**. Redstone power next to either beamer turns it off. |
| ![Arrow Turret](docs/previews/arrow_turret.png) | **Arrow Turret**<br>1 block tall | Turns to aim at hostile mobs within 20 blocks and shoots them with arrows that never run out. It ignores you, pets, villagers and animals. Hit it once to pick it up. |
| ![Keypad Door](docs/previews/keypad_door.png) | **Keypad Door**<br>2 blocks tall | Locked with a 6-digit code (see below). As hard to break as a diamond block. |
| ![Reinforced Iron Block](docs/previews/reinforced_iron_block.png) | **Reinforced Iron Block** | Much harder to mine than iron or diamond blocks and survives most explosions. |
| ![Reinforced Diamond Block](docs/previews/reinforced_diamond_block.png) | **Reinforced Diamond Block** | As strong as a netherite block. Explosions can't break it. |
| ![Security Uniform](docs/previews/security_uniform.png) | **Security Cap, Shirt, Pants and Boots** | A navy security uniform that protects you as well as diamond armor. Repair it with diamonds. |
| ![Secure Security Guide](docs/previews/security_guide.png) | **Secure Security Guide** | Every recipe and how to use each item. Lost it? Craft a new one. |

### Cameras and the Monitor

1. Place a **Monitor** and tap it. Press **New camera**, then **OK**.
2. Place a **Security Camera** or **Hanging Camera**. It's added to that monitor's list
   (Camera 1, Camera 2...).
3. Tap the Monitor and pick a camera to look through it. Move the joystick or swipe to turn
   the camera. You stay standing at the monitor.
4. **Sneak** while watching to open **Edit name**. Type a name and press **→** to save it and
   go back to the camera list. Close the list to stop watching.

Breaking a camera takes it off the list.

### Keypad Door

* Tap the door: the **first** 6-digit code you type becomes the door's code.
* After that, type the code to open it. It closes by itself after 5 seconds. A wrong code keeps
  it locked.
* **Sneak and tap** to change the code. You need the old code.

### Recipes

All on a crafting table. Each line is one row of the grid; `-` means an empty slot.

| Item | Recipe |
|---|---|
| Security Camera | `-  -  -`<br>`Glass  Observer  Iron Ingot`<br>`-  -  -` |
| Hanging Camera | `Iron Ingot  Iron Ingot  Iron Ingot`<br>`Glass  Observer  Glass`<br>`-  -  -` |
| Monitor | `Glass  Glass  Glass`<br>`Glass  Redstone Dust  Glass`<br>`Iron Ingot  Iron Ingot  Iron Ingot` |
| Laser Beamer | `Iron Ingot  -  -`<br>`Redstone Dust  Dispenser  -`<br>`Iron Ingot  -  -` |
| Arrow Turret | `-  Dispenser  -`<br>`-  Redstone Dust  -`<br>`Stick  -  Stick` |
| Keypad Door | `Iron Ingot  Iron Ingot`<br>`Stone Button  Redstone Dust`<br>`Iron Ingot  Iron Ingot` |
| Reinforced Iron Block | `-  Iron Block  -`<br>`Iron Block  -  Iron Block`<br>`-  Iron Block  -` |
| Reinforced Diamond Block | `-  Diamond Block  -`<br>`Diamond Block  -  Diamond Block`<br>`-  Diamond Block  -` |
| Security Cap | `Diamond  Diamond  Diamond`<br>`Diamond  Blue Dye  Diamond` |
| Security Shirt | `Diamond  Blue Dye  Diamond`<br>`Diamond  Diamond  Diamond`<br>`Diamond  Diamond  Diamond` |
| Security Pants | `Diamond  Diamond  Diamond`<br>`Diamond  Blue Dye  Diamond`<br>`Diamond  -  Diamond` |
| Security Boots | `Diamond  Blue Dye  Diamond`<br>`Diamond  -  Diamond` |
| Secure Security Guide | Book + Blue Dye (any slots) |

## The original designs

Everything was built from these hand-drawn designs by BLOCK Master, in [designs/](designs/).

| | |
|---|---|
| ![Security uniform, arrow turret, keypad door and reinforced blocks design](designs/uniform-turret-door-blocks.jpg) | ![Cameras, monitor and laser beamers design](designs/cameras-monitor-lasers.jpg) |

## Building from source

The textures, models and README previews are generated by a script, so the pixel art lives as
text grids in [tools/generate-assets.mjs](tools/generate-assets.mjs) and the recipes in
[tools/recipes.mjs](tools/recipes.mjs). With Node.js installed:

```sh
node tools/build.mjs
```

This regenerates the textures, models, recipes and `docs/previews`, checks every JSON file, and
writes `dist/SecureSecurity.mcaddon`. Commit the rebuilt file so the download link gets the
latest version.

| Folder | Contents |
|---|---|
| `packs/SecureSecurity_BP` | Behavior pack: blocks, items, turret entity, recipes, loot table, scripts (`scripts/`) |
| `packs/SecureSecurity_RP` | Resource pack: textures, models, armor, turret visuals, laser particle, names |
| `tools` | Art generator, recipe generator and build script |
| `designs` | The original hand-drawn designs |
| `docs/previews` | Preview pictures for this README |
| `dist` | The built `.mcaddon` |

---

Made by BLOCK Master. Not affiliated with or endorsed by Mojang or Microsoft.
