import { processResponse } from ".";
import { currentMultiverse, currentTimestep, formatter, nickname } from "../state";
import { succeedStep, timelinesFeed } from "../stepview";
import { updateDisplayedTlNw } from "../timeline";
import { createSuccessorStep, forkStep, TimeStep, timeStepDisplay } from "../timestep";
import { swapToView, View } from "../view";
import { ServerSentWorkerData } from "./message";

export type HDCNumberFormat = "standard" | "compact" | "scientific"

export type HDCSettings = {
  decimalPrecision: number;
  numberFormat: HDCNumberFormat;
  maxLdbdPlaces: number;
  enableGambling: boolean;
  enableSounds: boolean;
}

export const DEFAULT_SETTINGS: Readonly<HDCSettings> = Object.freeze({
  decimalPrecision: 2,
  numberFormat: "standard",
  maxLdbdPlaces: 15,
  enableGambling: true,
  enableSounds: false,
} as HDCSettings);

export type HDCSaveData = {
  edition: "3";

  wipeTimeoutEnd?: number;

  /**
   * The amount of Hot Dogs the user has (Hot Dog Count)
   */
  hdc: number;

  /**
   * The amount of Hot Dogs per second the user gets (Hot Dogs Per Second)
   */
  hdps: number;

  /**
   * The total worth of all assets owned by the user (Hot Dog Net Worth). This includes:
   * - Hot Dog count
   * - The summed cost of generators (e.g. Bun, Grill, Freezer)
   */
  hdnw: number;

  ownedButchers: number;
  ownedStands: number;
  ownedCarts: number;
  ownedTrucks: number;
  ownedPlantations: number;
  ownedFactories: number;
  ownedAbattoirs: number;
  ownedRestaurants: number;
  ownedFranchises: number;

  /**
   * The nickname chosen by the user.
   */
  nickname: string;

  /**
   * The settings selected by the user.
   */
  settings: HDCSettings;
}

export const DEFAULT_SAVE_DATA: Readonly<HDCSaveData> = Object.freeze({
  edition: "3",
  hdc: 0,
  hdps: 0,
  hdnw: 0,
  ownedButchers: 0,
  ownedStands: 0,
  ownedCarts: 0,
  ownedTrucks: 0,
  ownedPlantations: 0,
  ownedFactories: 0,
  ownedAbattoirs: 0,
  ownedRestaurants: 0,
  ownedFranchises: 0,
  nickname: nickname.value,
  settings: DEFAULT_SETTINGS,
});

export const decodeSaveData = function (
  data: string,
): HDCSaveData {
  try {
    const raw = Uint8Array.fromBase64(data);
    const decoder = new TextDecoder("utf-8");
    const text = decoder.decode(raw);

    const save = JSON.parse(text) as HDCSaveData;

    return save;
  } catch (e) {
    console.error(e);

    return DEFAULT_SAVE_DATA;
  }
};

export const generateEncodedSave = (from: HDCSaveData): string => {
  const saveData = from;
  const json = JSON.stringify(saveData);
  const encoder = new TextEncoder();
  const encoded = encoder.encode(json).toBase64();

  return encoded;
};

export const doSave = (data: HDCSaveData) => {
  if (currentTimestep == null) throw "Current timestep must not be null";
  if (currentMultiverse == null) throw "Current multiverse must not be null";

  // I will not guarantee that exiting the instance view won't ever clear
  // currentTimestep
  const step = currentTimestep;

  if (step.forkedTo != null && step.next != null) throw {
    success: false,
    error: {
      abbrev: "ECINV",
      message: "This step is already succeeded linearly and non-linearly, how did you get here?",
    }
  } satisfies ServerSentWorkerData;

  let nextStep: TimeStep;
  if (step.next != null) {
    // We need a non-linear continuation (a fork of the current step)
    nextStep = forkStep(step, data)[0];
  } else {
    // Linear continuation
    nextStep = createSuccessorStep(step, data);
  }

  const deltaSeconds = (nextStep.creationTime - step.creationTime) / 1000;
  const earnedPassive = step.instanceSave.hdps * deltaSeconds;
  nextStep.instanceSave.hdc += earnedPassive;
  nextStep.instanceSave.hdnw += earnedPassive;

  swapToView(View.GameTimelines);
  timelinesFeed.println(`${timeStepDisplay(nextStep)} +${formatter.value.format(earnedPassive)} hds (passive income from ${timeStepDisplay(step)})`);

  updateDisplayedTlNw(currentMultiverse.timelines[nextStep.tlNo]);
}
