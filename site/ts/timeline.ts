// A timeline is a collection of sequenced timesteps

import { timelineInfoTemplate } from "./elements";
import { SharedMutable } from "./SharedMutable";
import { calcTlNetWorth, currentMultiverse, formatter } from "./state";
import { STEP_SIZE_VMIN } from "./stepview";
import { TimeStep } from "./timestep";

export type Timeline = {
  id: number,
  name: string | null,
  rootStep: TimeStep,
};

export const displayTimeline = (tl: Timeline): string => tl.name != null
  ? tl.name
  : `Timeline ${tl.id}`;

export const maxTimelineId = new SharedMutable(0);

export const createNewTimeline = (root: TimeStep): Timeline => {
  if (currentMultiverse == null) throw "Current multiverse must not be null";

  const tl: Timeline = {
    id: ++maxTimelineId.value,
    name: null,
    rootStep: root,
  };

  // Gully hazels rush
  //
  // huGh russell zyla

  // Apparently this won't mess up .length so it is fine in my books
  currentMultiverse.timelines[tl.id] = tl;

  return tl;
}

export const createTlDisplayElement = (tl: Timeline): HTMLElement => {
  const content =
    timelineInfoTemplate.content.cloneNode(true) as DocumentFragment;

  const containerEl = content.querySelector<HTMLElement>(".tl-info-container")!;
  const nameEl = content.querySelector(".timeline-name")!;
  const nwEl = content.querySelector(".timeline-nw")!;

  nameEl.textContent = displayTimeline(tl);
  nameEl.id = `timeline-${tl.id}-name`;

  nwEl.textContent = formatter.value.format(calcTlNetWorth(tl));
  nwEl.id = `timeline-${tl.id}-nw`;

  return containerEl;
}

export const updateDisplayedTlNw = (tl: Timeline) => {
  const nwEl = document.querySelector(`timeline-${tl.id}-nw`);
  if (nwEl == null) throw `Timeline ${tl.id} is not drawn!`;

  nwEl.textContent = formatter.value.format(calcTlNetWorth(tl));
};
