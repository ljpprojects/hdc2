import { statsViewTemplate, viewArea } from "./elements";
import { exitMultiverseView, switchToMultiverseView } from "./multiverse";
import {currentMultiverse, currentTimestep} from "./state";
import { exitTimestepsView, switchToTimestepsView } from "./stepview";
import {exitInstanceView, switchToInstanceView} from "./instance/view";
import { switchToMainMenuView } from "./main-menu";
import { switchToHelpView } from "./help";

export let vminToPxConv = Math.min(window.innerWidth, window.innerHeight);
document.addEventListener("resize", (_e) => {
    vminToPxConv = Math.min(window.innerWidth, window.innerHeight);
});

export const vminToPx = (vmin: number) => vmin * vminToPxConv / 100;

export const switchToStatsView = () => {
    const view = statsViewTemplate.content.cloneNode(true);

    // We won't populate anything just yet
    // this is only a proof of concept after all

    viewArea.replaceChildren(view);
};

export enum View {
  Stats,
  GameMultiverses,
  GameTimelines,
  GameInstance,
  LastGameView,
  Menu,
  Help,
  Title
}

export const viewToString = (v: View): string => {
  switch (v) {
    case View.Stats:
      return "stats";
    case View.GameMultiverses:
      return "game-multiverses";
    case View.GameTimelines:
      return "game-timelines";
    case View.GameInstance:
      return "game-instance";
    case View.LastGameView:
      throw "Cannot stringify View.LastGameView";
    case View.Help:
      return "help";
    case View.Menu:
      return "menu";
    case View.Title:
      return "title";
    }
}

export const isGameView = (v: View) => {
    switch (v) {
        case View.GameMultiverses:
        case View.GameTimelines:
        case View.GameInstance:
            return true;
        default:
            return false;
    }
}

export const higherGameView = (v: View) => {
    if (!isGameView(v)) throw "The given view must be a game view";
    switch (v) {
        case View.GameInstance:
            return View.GameTimelines;
        case View.GameTimelines:
            return View.GameMultiverses;
        case View.GameMultiverses:
            return View.LastGameView;
        default:
            throw "Unreachable";
    }
}

export let currentView: View = View.Title; // Default view
let lastGameView: View | null;

export const swapToView = (v: View) => {
  if (v === currentView) return;

  // Run the 'destructors'
  switch (currentView) {
    case View.GameMultiverses:
      exitMultiverseView();
      break;
    case View.GameTimelines:
      exitTimestepsView();
      break;
    case View.GameInstance:
      exitInstanceView();
      break;
  }

  if (isGameView(currentView)) {
      lastGameView = currentView;
  }

  switch (v) {
    case View.Stats:
      switchToStatsView();
      break;
    case View.GameMultiverses:
      switchToMultiverseView();
      break;
    case View.GameTimelines:
      if (currentMultiverse == null) throw "Must have current multiverse set";
      console.warn("ROOTEST ROOT", currentMultiverse.timelines[0].rootStep);
      switchToTimestepsView(currentMultiverse.timelines[0].rootStep);
      break;
    case View.GameInstance:
      if (currentTimestep == null) throw "Must have current timestep set";
      switchToInstanceView();
      break;
    case View.LastGameView:
      if (lastGameView === v) {
        v = higherGameView(v);
        break;
      }

      v = lastGameView ?? View.GameMultiverses;
    case View.Menu:
      switchToMainMenuView();
      break;
    case View.Help:
      switchToHelpView();
      break;
  }

  viewArea.dataset.showing = viewToString(v);
  currentView = v;
}
