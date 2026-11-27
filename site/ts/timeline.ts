// A timeline is a collection of sequenced timesteps

import { timestepLineConnTemplate, timestepTemplate } from "./elements";
import { countStepsLinear, countStepsNonLinear, TimeStep } from "./timestep";

export type Timeline = {
  rootStep: TimeStep,
  creation: number,
  name: string,
  id: string, // 9 byte ID for the timeline, base64 encoded to 12 bytes
};

