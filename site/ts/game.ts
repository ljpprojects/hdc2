import './hdc2-menu';
import { SharedMutable } from "./SharedMutable";

let lastTime = 0;
export const shouldQuitEventLoop = new SharedMutable(false);
export const evloop = (time: number) => {
  lastTime = time;

  if (!shouldQuitEventLoop.value) {
    requestAnimationFrame(evloop);
  }
};

requestAnimationFrame(evloop);

import { gameViewButton, helpViewButton, localLoadMenu, menuViewButton, statsViewButton } from "./elements";
import { swapToView, View } from "./view";
import "./state";
import { load } from "./save";

statsViewButton.addEventListener("click", () => swapToView(View.Stats));

// TODO: save which game view we are in when switching from this
gameViewButton.addEventListener("click", () => swapToView(View.GameMultiverses));

menuViewButton.addEventListener("click", () => swapToView(View.Menu));

helpViewButton.addEventListener("click", () => swapToView(View.Help));

// init game state
load();

import { messageListener } from "./instance";
import "./title";

window.addEventListener("message", messageListener);
