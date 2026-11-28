import { timestepLineConnTemplate, timestepTemplate } from "./elements";
import { DBData } from "./instance/message";
import { ChunkedPannable } from "./pannable";

// A timestep can be represented just as a save of an instance, with some other
// metadata
export type TimeStep = {
  next: TimeStep | null,
  forkedTo: TimeStep | null,
  instanceSave: DBData,
  creationTime: number, // UNIX timestamp (in ms)
  id: string, // 12 byte ID (base64-encoded, 9 bytes raw) for the time step
};

/**
 * Count steps in a linear sequence only (not following forks).
 *
 * @param root The root step
 * @returns The number of steps, not following forks
 */
export const countStepsLinear = (root: TimeStep) => {
  let n = 0;
  let s: TimeStep | null = root;
  for (; s != null; n++, s = s.next) { }

  return n;
}

// Why use recursion when you can have a state machine?

enum CSNLIKontKind {
  CountLinear,
  Add,
  Done,
}

type CSNLIDoneKont = {
  kind: CSNLIKontKind.Done
};

type CSNLICountLinearKont = {
  kind: CSNLIKontKind.CountLinear,
  nextStep: TimeStep | null,
  n: number,
};

type CSNLIAddKont = {
  kind: CSNLIKontKind.Add,
  forkedCount: number,
};

type CSNLIKont = (CSNLIDoneKont | CSNLICountLinearKont | CSNLIAddKont);

enum CSNLIState {
  Count,
  Apply
}

/**
 * Count steps in a non-linear sequence (following forks recursively, although
 * this function is iterative).
 * @param root The root timestep
 * @returns The number of steps, following forks
 */
export const countStepsNonLinear = (root: TimeStep): number => {
  const konts: CSNLIKont[] = [{
    kind: CSNLIKontKind.Done
  }];

  let state = CSNLIState.Count;
  let step: TimeStep | null = root;
  let n = 0;

  while (true) {
    switch (state) {
      case CSNLIState.Count:
        if (step == null) {
          // Base case is to pass n to the kont
          state = CSNLIState.Apply;
          continue;
        };

        // Queue up counting the linear steps
        konts.push({
          kind: CSNLIKontKind.CountLinear,
          nextStep: step.next,
          n
        });

        // Count forked steps now (using n = 0)
        n = 0;
        step = step.forkedTo;

        continue;
      case CSNLIState.Apply:
        const kont = konts[konts.length - 1];
        switch (kont.kind) {
          case CSNLIKontKind.Done:
            return n;
          case CSNLIKontKind.CountLinear:
            // The forked count is in n

            konts.pop();
            konts.push({
              kind: CSNLIKontKind.Add,
              forkedCount: n,
            });

            n = kont.n + 1;
            step = kont.nextStep;
            state = CSNLIState.Count;
            continue;
          case CSNLIKontKind.Add:
            // n has the linear count

            n += kont.forkedCount;
            konts.pop();
            continue;
        }
    }
  }
}

// Might be null, rescan when switching to this view!!!
export let timelinesArea: HTMLElement | null = null;
export let tsScrollContainer: HTMLElement | null = null;

let timestepPan: ChunkedPannable;

export const scanTsElements = () => {
  timelinesArea = document.getElementById("timelines-area")!;
  tsScrollContainer = document.getElementById("ts-scroll-container")!;
  timestepPan = new ChunkedPannable(tsScrollContainer, {
    interact: timelinesArea
  });
}

export const STEP_SIZE_VMIN = 10; // Keep in sync with stylesheet!!!
export const CONN_HEIGHT_VMIN = 5; // Keep in sync with stylesheet!!!
export const CONN_WIDTH_VMIN = 1; // Keep in sync with stylesheet!!!
export const TIMELINE_PAD_VMIN = 5;

export let vminToPxConv = Math.min(window.innerWidth, window.innerHeight);
document.addEventListener("resize", (_e) => {
  vminToPxConv = Math.min(window.innerWidth, window.innerHeight);
})

const vminToPx = (vmin: number) => vmin * vminToPxConv / 100;

let currentPos: [number, number] = [0, 0];

const drawStep = (step: TimeStep, succeeded: boolean = false) => {
  if (tsScrollContainer == null) throw "tsScrollContainer is null";

  const content = timestepTemplate.content.cloneNode(true) as DocumentFragment;
  const stepEl = content.querySelector<HTMLElement>(".timestep")!;

  stepEl.style.left = `${currentPos[0]}px`;
  stepEl.style.top = `${currentPos[1]}px`;
  stepEl.title = step.id;

  timestepPan.insertElement(stepEl, currentPos);

  currentPos[1] += vminToPx(STEP_SIZE_VMIN);

  const connContent =
    timestepLineConnTemplate.content.cloneNode(true) as DocumentFragment;

  const connEl = connContent.querySelector<HTMLElement>(".ts-line-con")!;

  const connX = currentPos[0] + vminToPx(STEP_SIZE_VMIN) / 2
    - vminToPx(CONN_WIDTH_VMIN) / 2;

  connEl.style.left = `${connX}px`;
  connEl.style.top = `${currentPos[1]}px`;
  connEl.title = step.id;

  timestepPan.insertElement(connEl, [connX, currentPos[1]]);

  currentPos[1] += vminToPx(CONN_HEIGHT_VMIN);

  if (!succeeded) {
    const conn2Content =
      timestepLineConnTemplate.content.cloneNode(true) as DocumentFragment;

    const conn2El = conn2Content.querySelector<HTMLElement>(".ts-line-con")!;

    conn2El.style.width = `${vminToPx(STEP_SIZE_VMIN)}px`;
    conn2El.style.height = `${vminToPx(CONN_WIDTH_VMIN)}px`;
    conn2El.style.left = `${currentPos[0]}px`;
    conn2El.style.top = `${currentPos[1]}px`;
    conn2El.title = step.id;

    timestepPan.insertElement(conn2El, currentPos);
  }
};

const drawFork = (forked: TimeStep, succeeded: boolean = false) => {
  if (tsScrollContainer == null) throw "tsScrollContainer is null";

  const oldX = currentPos[0];

  currentPos[0] += vminToPx(STEP_SIZE_VMIN) + vminToPx(TIMELINE_PAD_VMIN);

  // Draw connector from old x pos to current x pos

  const connY = currentPos[1] - vminToPx(CONN_HEIGHT_VMIN) / 2
    - vminToPx(CONN_WIDTH_VMIN) / 2;

  const connX = oldX + vminToPx(STEP_SIZE_VMIN) / 2
    + vminToPx(CONN_WIDTH_VMIN) / 2;

  const conn1Content =
    timestepLineConnTemplate.content.cloneNode(true) as DocumentFragment;

  const conn1El = conn1Content.querySelector<HTMLElement>(".ts-line-con")!;

  conn1El.style.height = `${vminToPx(CONN_WIDTH_VMIN)}px`;
  conn1El.style.width = `${currentPos[0] - oldX}px`;
  conn1El.style.left = `${connX}px`;
  conn1El.style.top = `${connY}px`;
  conn1El.title = forked.id;

  const conn2Content =
    timestepLineConnTemplate.content.cloneNode(true) as DocumentFragment;

  const conn2El = conn2Content.querySelector<HTMLElement>(".ts-line-con")!;

  const conn2X = currentPos[0] + vminToPx(STEP_SIZE_VMIN) / 2
    - vminToPx(CONN_WIDTH_VMIN) / 2;

  conn2El.style.left = `${conn2X}px`;
  conn2El.style.top = `${connY}px`;
  conn2El.title = forked.id;

  // Pollute that DOM baby!!!!
  timestepPan.insertElement(conn1El, [connX, connY]);
  timestepPan.insertElement(conn2El, [conn2X, connY]);

  drawStep(forked, succeeded);
};

// haha let's try to do an iterative version of this!!! HAHAHAH!!! Yay it has
// backtracking too!!! HAHAHHAHAHHAHAHHAHAHHAHAJZCJGKFgawrleK>W%unb rvpleagru/I
// ZBn;cXM
export const drawStepTree = (root: TimeStep) => {
  // When there is a fork push the step we need to fork from to this stack
  const forkStack: { s: TimeStep, pos: [number, number] }[] = [];
  let currentStep = root;
  let followFork = false;

  while (true) {
    if (followFork) {
      currentStep = currentStep.forkedTo!;
      drawFork(currentStep, currentStep.next != null);
      followFork = false;
    } else {
      // Draw this step
      drawStep(currentStep, currentStep.next != null);
    }

    // If this node is forked, push it to the forkStack
    if (currentStep.forkedTo != null) forkStack.push({
      s: currentStep,
      pos: structuredClone(currentPos) as [number, number]
    });

    // If the next step is null then we need to continue down the top of the
    // fork stack, or break if it is empty
    if (currentStep.next == null) {
      if (forkStack.length === 0) break;

      const { s, pos } = forkStack.pop()!;

      currentStep = s;
      currentPos = pos;
      followFork = true;
      continue;
    }

    currentStep = currentStep.next;
  }
};

export const clearDrawnSteps = () => {
  tsScrollContainer?.replaceChildren();
  currentPos = [0, 0];
}
