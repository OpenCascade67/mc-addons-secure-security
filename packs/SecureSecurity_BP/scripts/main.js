// Secure Security — by BLOCK Master
import { system } from "@minecraft/server";
import { initCameras, monitorComponent } from "./cameras.js";
import { initDoors, keypadDoorComponent } from "./door.js";
import { initGuide } from "./guide.js";
import { laserComponent } from "./laser.js";
import { initTurrets } from "./turret.js";

system.beforeEvents.startup.subscribe((event) => {
  event.blockComponentRegistry.registerCustomComponent("ss:keypad_door", keypadDoorComponent);
  event.blockComponentRegistry.registerCustomComponent("ss:monitor", monitorComponent);
  event.blockComponentRegistry.registerCustomComponent("ss:laser", laserComponent);
});

initDoors();
initCameras();
initTurrets();
initGuide();
