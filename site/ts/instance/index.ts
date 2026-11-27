import { TimeStep } from "../timestep";

export let currentTimeStep: TimeStep;
export let isInPresent = false;

export const enterTimeStep = (step: TimeStep, isPresent: boolean) => {
  currentTimeStep = step;
  isInPresent = isPresent;
}
