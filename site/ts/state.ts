import { Multiverse } from "./multiverse";
import { SharedMutable } from "./SharedMutable";
import { Timeline } from "./timeline";
import { countStepsLinear, reduceStepTreeLinear, TimeStep } from "./timestep";
import { swapToView, View } from "./view";

export const PLACEHOLDER_NICKNAME = "<not given>";

export const hds = new SharedMutable<number>(0);
export const nickname = new SharedMutable<string>(PLACEHOLDER_NICKNAME);
export const multiverses = new SharedMutable<Multiverse[]>([]);
export const steps = new SharedMutable<TimeStep[]>([]);
export let testModeEnabled = false;

export let currentMultiverse: Multiverse | null = null;
export let currentTimestep: TimeStep | null = null;

let accumulatedRest = 0; // Periods where the tab was not focused are deducted from playtime when saving
export let playtime = new SharedMutable<number>(0);

let ptLastSample: number = 0;
export const getPlaytimeMs = (): number => {
  const now = performance.now();
  const elapsedMs = now - ptLastSample;

  ptLastSample = now;

  playtime.value -= accumulatedRest;
  playtime.value += elapsedMs;

  accumulatedRest = 0;

  return playtime.value;
};

// @ts-ignore
window.getPlaytimeMs = getPlaytimeMs;

export const enterMultiverse = (mv: Multiverse) => {
  currentMultiverse = mv;

  // Switch to the timeline view
  swapToView(View.GameTimelines);
}

export const enterTimestep = (ts: TimeStep) => {
  currentTimestep = ts;

  // Switch to the instance view
  swapToView(View.GameInstance);
}

export const calcTlNetWorth = (tl: Timeline): number => {
  const l = countStepsLinear(tl.rootStep);

  return reduceStepTreeLinear<[number, TimeStep | null]>(
    tl.rootStep,
    ([acc, last], step, i) => {
      const d = l - i - 1;
      const w = Math.pow(2, 0.5 - d);
      const delta = step.instanceSave.hdnw - (last?.instanceSave?.hdnw ?? 0);
      return [acc + w * delta, step];
    },
    [0, null]
  )[0];
}

export const calcMvNetWorth = (mv: Multiverse) => {
  let acc = 0;
  for (const tl of mv.timelines) {
    acc += calcTlNetWorth(tl);
  }

  return acc;
}

// @ts-ignore
window.enableTestMode = () => {
  testModeEnabled = true;
}

// @ts-ignore
window.disableTestMode = () => {
  testModeEnabled = false;
}

// @ts-ignore
window.toggleTestMode = () => {
  testModeEnabled = !testModeEnabled;
}

if (window.location.hostname === "localhost:8787") testModeEnabled = true;

export const formatter = new SharedMutable(
  new Intl.NumberFormat(navigator.language, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: true,
    notation: "standard",
    localeMatcher: "best fit",
  }),
);

let uperiodBegin: number;

document.addEventListener("visibilitychange", (e) => {
  if (!document.hidden) {
    const elapsedMs = performance.now() - uperiodBegin;
    accumulatedRest += elapsedMs;
    return;
  }

  uperiodBegin = performance.now();
})
