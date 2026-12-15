// Secure Security Guide: a book you get when you first join the world.
// Use it to read every recipe and how each item works.
import { ItemStack, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { isAlive, showForm } from "./util.js";

const GUIDE = "ss:security_guide";

const grid = (...rows) => rows.map((r) => "  " + r.join("  |  ")).join("\n");
const E = "-";

const PAGES = [
  {
    name: "Security Camera",
    icon: "textures/items/ss_icon_security_camera",
    recipe: grid([E, E, E], ["Glass", "Observer", "Iron Ingot"], [E, E, E]),
    text:
      "Place it on the side of a block.\n" +
      "Connect it to a Monitor, then look through it from the Monitor.\n" +
      "While watching, look around to turn the camera.",
  },
  {
    name: "Hanging Camera",
    icon: "textures/items/ss_icon_hanging_camera",
    recipe: grid(["Iron Ingot", "Iron Ingot", "Iron Ingot"], ["Glass", "Observer", "Glass"], [E, E, E]),
    text:
      "Place it under a block, like on a ceiling. It faces you when you place it.\n" +
      "Connect it to a Monitor. It can look all the way around.",
  },
  {
    name: "Monitor",
    icon: "textures/items/ss_icon_monitor",
    recipe: grid(["Glass", "Glass", "Glass"], ["Glass", "Redstone Dust", "Glass"], ["Iron Ingot", "Iron Ingot", "Iron Ingot"]),
    text:
      "Tap it to open the camera list.\n\n" +
      "§lAdd a camera:§r press New camera, press OK, then place a camera.\n\n" +
      "§lWatch:§r pick a camera. Look around to turn it.\n\n" +
      "§lRename / go back:§r sneak while watching. Type a name and press the arrow to save it and go back to the list. Press X on the list to stop watching.\n\n" +
      "Breaking a camera takes it off the list.",
  },
  {
    name: "Laser Beamer",
    icon: "textures/items/ss_icon_laser_beamer",
    recipe: grid(["Iron Ingot", E, E], ["Redstone Dust", "Dispenser", E], ["Iron Ingot", E, E]),
    text:
      "Place two on the sides of blocks, facing each other in a straight line, up to 30 blocks apart. " +
      "A laser appears between them.\n\n" +
      "§cThe laser hurts anyone who touches it (2.5 hearts every second), even you!§r\n\n" +
      "Put redstone power next to either beamer (lever, button, redstone torch...) to turn the laser off.",
  },
  {
    name: "Arrow Turret",
    icon: "textures/items/ss_arrow_turret",
    recipe: grid([E, "Dispenser", E], [E, "Redstone Dust", E], ["Stick", E, "Stick"]),
    text:
      "Place it on the ground. When a hostile mob comes within 20 blocks, the turret turns to aim and shoots arrows at it. " +
      "It never runs out of arrows.\n\n" +
      "It won't aim at you, your pets, villagers or animals, but don't stand in front of it!\n\n" +
      "Hit it once to pick it back up.",
  },
  {
    name: "Keypad Door",
    icon: "textures/items/ss_keypad_door",
    recipe: grid(["Iron Ingot", "Iron Ingot"], ["Stone Button", "Redstone Dust"], ["Iron Ingot", "Iron Ingot"]),
    text:
      "Needs 2 blocks of space.\n\n" +
      "Tap it: the §lfirst§r 6-digit code you type becomes the door's code.\n" +
      "After that, type the code to open it. It closes by itself after 5 seconds.\n" +
      "A wrong code keeps it locked.\n\n" +
      "Sneak and tap to change the code (you need the old one).\n\n" +
      "As hard to break as a Diamond Block.",
  },
  {
    name: "Reinforced Iron Block",
    icon: "textures/blocks/ss_reinforced_iron_block",
    recipe: grid([E, "Iron Block", E], ["Iron Block", E, "Iron Block"], [E, "Iron Block", E]),
    text: "A super strong building block. Much harder to mine than iron or diamond blocks, and it survives most explosions.",
  },
  {
    name: "Reinforced Diamond Block",
    icon: "textures/blocks/ss_reinforced_diamond_block",
    recipe: grid([E, "Diamond Block", E], ["Diamond Block", E, "Diamond Block"], [E, "Diamond Block", E]),
    text: "As strong as a Netherite Block. Explosions can't break it.",
  },
  {
    name: "Security Uniform",
    icon: "textures/items/ss_security_shirt",
    recipe:
      "§lSecurity Cap§r\n" +
      grid(["Diamond", "Diamond", "Diamond"], ["Diamond", "Blue Dye", "Diamond"]) +
      "\n\n§lSecurity Shirt§r\n" +
      grid(["Diamond", "Blue Dye", "Diamond"], ["Diamond", "Diamond", "Diamond"], ["Diamond", "Diamond", "Diamond"]) +
      "\n\n§lSecurity Pants§r\n" +
      grid(["Diamond", "Diamond", "Diamond"], ["Diamond", "Blue Dye", "Diamond"], ["Diamond", E, "Diamond"]) +
      "\n\n§lSecurity Boots§r\n" +
      grid(["Diamond", "Blue Dye", "Diamond"], ["Diamond", E, "Diamond"]),
    text: "A navy security uniform. Each piece protects you as well as diamond armor. Repair it with diamonds.",
  },
  {
    name: "This Guide",
    icon: "textures/items/ss_security_guide",
    recipe: "Shapeless: Book + Blue Dye",
    text: "Lost your guide? Craft a new one.",
  },
];

async function openGuide(player) {
  while (isAlive(player)) {
    const menu = new ActionFormData().title("Secure Security Guide").body("by BLOCK Master\n\nPick something to learn about it.");
    for (const page of PAGES) menu.button(page.name, page.icon);
    const res = await showForm(menu, player);
    if (!res || res.canceled || res.selection === undefined) return;
    const page = PAGES[res.selection];
    const detail = new ActionFormData()
      .title(page.name)
      .body(`§6§lRecipe§r §7(crafting table)§r\n${page.recipe}\n\n§6§lHow to use§r\n${page.text}`)
      .button("< Back");
    const back = await showForm(detail, player);
    if (!back || back.canceled) return;
  }
}

export function initGuide() {
  world.afterEvents.itemUse.subscribe((event) => {
    if (event.itemStack?.typeId !== GUIDE) return;
    openGuide(event.source).catch((e) => console.warn(`[Guide] ${e}`));
  });

  // Give the guide the first time a player joins.
  world.afterEvents.playerSpawn.subscribe((event) => {
    const player = event.player;
    if (!event.initialSpawn || player.getDynamicProperty("ss:got_guide")) return;
    system.runTimeout(() => {
      if (!isAlive(player)) return;
      const inv = player.getComponent("minecraft:inventory")?.container;
      if (!inv) return;
      const left = inv.addItem(new ItemStack(GUIDE, 1));
      if (left) player.dimension.spawnItem(left, player.location);
      player.setDynamicProperty("ss:got_guide", true);
      player.sendMessage("§6[Secure Security]§r You got the §lSecure Security Guide§r! Use it to see every recipe.");
    }, 40);
  });
}
