import { HDCSaveData } from "./instance/state";
import { SharedMutable } from "./SharedMutable";
import { getPlaytimeMs, steps } from "./state";
import { createNewTimeline, maxTimelineId, Timeline } from "./timeline";

// A timestep can be represented just as a save of an instance, with some other
// metadata
export type TimeStep = {
  id: number,
  name: string | null,

  next: TimeStep | null,
  forkedTo: TimeStep | null,

  instanceSave: HDCSaveData,
  creationTime: number, // The time of creation of the timestep, in playtime

  tlNo: number,
};

export const timeStepDisplay = (s: TimeStep) => s.name != null
    ? `${s.name} (${s.id.toString(16)})`
    : `Step ${s.id.toString(16)}`

export const stepForkDisplay = (f: TimeStep, t: TimeStep) =>
  `${timeStepDisplay(f)} => ${timeStepDisplay(t)}`

export const stepContDisplay = (f: TimeStep, t: TimeStep) =>
    `${timeStepDisplay(f)} -> ${timeStepDisplay(t)}`

export const reduceStepTreeLinear = <R>(root: TimeStep, f: (state: R, cur: TimeStep, i: number) => R, init: R): R => {
    let r = init;
    let s: TimeStep | null = root;
    for (let i = 0; s != null; s = s.next) {
        r = f(r, s, i++);
    }

    return r;
}

export const reduceStepTreeNonLinear = <R>(root: TimeStep, f: (state: R, cur: TimeStep, i: number) => R, init: R): R => {
    // When there is a fork push the step we need to fork from to this stack
    const forkStack: TimeStep[] = [];
    let currentStep = root;
    let res = init;
    let i = 0;

    while (true) {
        res = f(res, currentStep, i++);

        // If this node is forked, push it to the forkStack
        if (currentStep.forkedTo != null) forkStack.push(currentStep);

        // If the next step is null then we need to continue down the top of the
        // fork stack, or break if it is empty
        if (currentStep.next == null) {
            if (forkStack.length === 0) break;

            const s = forkStack.pop()!;
            currentStep = s.forkedTo!;

            continue;
        }

        currentStep = currentStep.next;
    }

    return res;
};

/**
 * Count steps in a linear sequence only (not following forks).
 *
 * @param root The root step
 * @returns The number of steps, not following forks
 */
export const countStepsLinear = (root: TimeStep): number =>
    reduceStepTreeLinear(root, (acc) => acc + 1, 0);

/**
 * Count steps in a non-linear sequence (following forks recursively, although
 * this function is iterative).
 * @param root The root timestep
 * @returns The number of steps, following forks
 */
export const countStepsNonLinear = (root: TimeStep | null): number =>
    root == null ? 0 : reduceStepTreeNonLinear(root, (acc) => acc + 1, 0);

export const maxStepId = new SharedMutable(0);

/**
 * Creates a new step which succeeds the last one via a linear continuation (by
 * setting s.next to the new step)
 * @param s The step to succeed
 * @param newSave The new save for the successor step
 * @returns The new step
 */
export const createSuccessorStep = (
  s: TimeStep,
  newSave: HDCSaveData
): TimeStep => {
  const n: TimeStep = {
    id: ++maxStepId.value,
    creationTime: getPlaytimeMs(),
    name: null,
    next: null,
    forkedTo: null,
    instanceSave: newSave,
    tlNo: s.tlNo, // linear continuation; uses the same tlNo
  };

  s.next = n;

  // Push new step to master list
  steps.value.push(n);

  return n;
}

/**
 * Creates a new step which succeeds the last one via a non-linear continuation
 * (by setting s.forkedTo to the new step). This is only reliable if EVERY fork
 * created is produced by this function!!!
 *
 * Also creates a new timeline.
 *
 * @param s The step to succeed
 * @param newSave The new save for the forked step
 * @returns The new step and the new timeline
 */
export const forkStep = (
  s: TimeStep,
  newSave: HDCSaveData
): [TimeStep, Timeline] => {
  const n: TimeStep = {
    id: ++maxStepId.value,
    creationTime: getPlaytimeMs(),
    name: null,
    next: null,
    forkedTo: null,
    instanceSave: newSave,
    tlNo: 0,
  };

  // Create the new timeline
  const tl = createNewTimeline(n);

  s.forkedTo = n;
  n.tlNo = tl.id;

  // Push new step to master list
  steps.value.push(n);

  return [n, tl];
}
