// A timeline is a collection of sequenced timesteps

import { TimeStep } from "./timestep";

export type Timeline = {
  id: number,
  name: string | null,
  rootStep: TimeStep,
};

