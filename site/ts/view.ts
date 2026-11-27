import { statsViewTemplate, viewArea } from "./elements";
import { exitMultiverseView, switchToMultiverseView } from "./multiverse";

export const switchToStatsView = () => {
  const view = statsViewTemplate.content.cloneNode(true);

  // We won't populate anything just yet, this is only a proof of concept after
  // all

  viewArea.replaceChildren(view);
};

export enum View {
  Stats,
  GameMultiverses,
  GameTimelines,
  GameInstance,
  Menu,
  Help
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
      return "game-instances";
    case View.Help:
      return "default";
    case View.Menu:
      return "menu";
  }
}

export let currentView: View = View.Help; // Default view

export const swapToView = (v: View) => {
  if (v === currentView) return;

  // Run the 'destructors'
  switch (currentView) {
    case View.GameMultiverses:
      exitMultiverseView();
      break;
  }

  switch (v) {
    case View.Stats:
      switchToStatsView();
      break;
    case View.GameMultiverses:
      switchToMultiverseView();
      break;
    default:
      return;
  }

  viewArea.dataset.showing = viewToString(v);
  currentView = v;
}
