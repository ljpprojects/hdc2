import { SharedMutable } from "./SharedMutable";
import { TimeStep } from "./timestep";

let lastTime = 0;
export const shouldQuitEventLoop = new SharedMutable(false);
export const evloop = (time: number) => {
  lastTime = time;

  if (!shouldQuitEventLoop.value) {
    requestAnimationFrame(evloop);
  }
};

requestAnimationFrame(evloop);

import { gameViewButton, statsViewButton } from "./elements";
import { swapToView, switchToStatsView, View } from "./view";
import { scanPannables } from "./pannable";
import "./state";

statsViewButton.addEventListener("click", () => swapToView(View.Stats));

// TODO: save which game view we are in when switching from this
gameViewButton.addEventListener("click", () => swapToView(View.GameMultiverses));

scanPannables();
