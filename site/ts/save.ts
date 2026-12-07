import { ClientUserSaveActionData } from "../../shared/types";
import { DEFAULT_SAVE_DATA as DEFAULT_INSTANCE_SAVE } from "./instance/state";
import { Multiverse } from "./multiverse";
import { hds, multiverses, nickname, PLACEHOLDER_NICKNAME, steps } from "./state";
import { Timeline } from "./timeline";
import { TimeStep } from "./timestep";

export type HDC2SaveData = {
  nickname: string,
  netWorth: number,
  hds: number,
  multiverses: Multiverse[],
  steps: TimeStep[],
};

export const DEFAULT_ROOT_STEP: Readonly<TimeStep> = Object.freeze({
  id: 0,
  creationTime: Date.now(),
  instanceSave: structuredClone(DEFAULT_INSTANCE_SAVE),
  name: null,
  next: null,
  forkedTo: null,
  tlNo: 0
});

export const DEFAULT_TIMELINE: Readonly<Timeline> = Object.freeze({
  id: 0,
  name: null,
  rootStep: structuredClone(DEFAULT_ROOT_STEP),
});

export const DEFAULT_MULTIVERSE: Readonly<Multiverse> = Object.freeze({
  id: 0,
  name: "lmnopoverse",
  timelines: [structuredClone(DEFAULT_TIMELINE)],
});

export const DEFAULT_SAVE_DATA: Readonly<HDC2SaveData> = Object.freeze({
  nickname: PLACEHOLDER_NICKNAME,
  netWorth: 0,
  hds: 0,
  multiverses: [DEFAULT_MULTIVERSE],
  steps: [structuredClone(DEFAULT_ROOT_STEP)],
});

// Used for saving to file
export const encodeSave = async (data: HDC2SaveData) => {
  const json = JSON.stringify(data);

  const js = new Blob([json]).stream();
  const cs = js.pipeThrough(new CompressionStream("deflate"));
  const res = new Response(cs);

  return await res.bytes();
}

export const prepareSave = (): HDC2SaveData => ({
  nickname: nickname.value,
  netWorth: 0, // TODO: net worth calculations
  hds: hds.value,
  multiverses: multiverses.value,
  steps: steps.value,
})

export const loadSaveData = (save: HDC2SaveData) => {
  hds.value = save.hds;
  multiverses.value = save.multiverses;
  steps.value = save.steps;
  nickname.value = save.nickname;
};

// Placeholder fn, just populates default save for now
export const load = async () => {
  loadSaveData(DEFAULT_SAVE_DATA);
}
