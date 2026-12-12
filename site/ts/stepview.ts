import { ContextMenu } from "./ctxmenu";
import { deleteTsActionButton, forkTsActionButton, isolateTlActionButton, timelinesViewTemplate, timestepEnterActionButton, timestepLineConnTemplate, timestepTemplate, tsEditNicknameActionButton, viewArea } from "./elements";
import { LineFeed } from "./linefeed";
import { ChunkedPannable } from "./pannable";
import { currentMultiverse, enterTimestep, formatter } from "./state";
import { createTlDisplayElement, maxTimelineId } from "./timeline";
import { stepContDisplay, stepForkDisplay, TimeStep, timeStepDisplay } from "./timestep";
import { vminToPx } from "./view";

// Used to draw new steps without redrawing the entire step tree
let stepInfoMap = new Map<number, { pos: [number, number], tlNo: number }>();

// Might be null, rescan when switching to this view!!!
export let timelinesArea: HTMLElement | null = null;
export let tsScrollContainer: HTMLElement | null = null;

export let timestepPan: ChunkedPannable;
export let timelinesFeed: LineFeed;

export const scanTsElements = () => {
  timelinesArea = document.getElementById("timelines-area")!;
  timelinesArea.addEventListener("click", () => {
    timestepCxMenu.hideMenu();
    timestepConnCxMenu.hideMenu();
    forkConnCxMenu.hideMenu();
  });

  tsScrollContainer = document.getElementById("ts-scroll-container")!;
  timestepPan = new ChunkedPannable(tsScrollContainer, {
    interact: timelinesArea
  });

  timelinesFeed = new LineFeed([
    document.getElementById("quick-stats-line1")!,
    document.getElementById("quick-stats-line2")!,
  ]);

  timelinesFeed.println("---");
  timelinesFeed.println("---");
};

export const timestepCxMenu = new ContextMenu<TimeStep | null>([
    deleteTsActionButton,
    tsEditNicknameActionButton,
    timestepEnterActionButton,
], "ts-ctxmenu");

export const timestepConnCxMenu = new ContextMenu<TimeStep | null>([
    forkTsActionButton,
], "ts-conn-ctxmenu");

export const forkConnCxMenu = new ContextMenu<{ from: TimeStep, to: TimeStep } | null>([
    isolateTlActionButton,
], "ts-conn-ctxmenu");

timestepEnterActionButton.addEventListener("click", () => {
    const step = timestepCxMenu.ctx;
    if (step == null) return;

    enterTimestep(step);
})

let savedViews = new Map<number, ParentNode | null>();

export const switchToTimestepsView = (rootestRoot: TimeStep) => {
  if (currentMultiverse == null) return;

  // TODO: get saved views working here
  //const savedView = savedViews.get(currentMultiverse.id);
  //if (savedView != null) {
  //  viewArea.replaceChildren(...savedView.childNodes);

  //  scanTsElements();
  //  timestepPan.pan = [0, 0];

  //  return;
  //}

  const view = timelinesViewTemplate.content.cloneNode(true) as ParentNode;
  viewArea.replaceChildren(view);

  scanTsElements();

  currentY = 0;
  drawStepTree(rootestRoot);
  timestepPan.pan = [timestepPan.chunkWidth / 6, timestepPan.chunkHeight / 6];
}

export const exitTimestepsView = () => {
  if (currentMultiverse == null) return;
  savedViews.set(currentMultiverse.id, viewArea.cloneNode(true) as ParentNode);
  timestepCxMenu.hideMenu();
  timestepConnCxMenu.hideMenu();
  forkConnCxMenu.hideMenu();
}

export const STEP_SIZE_VMIN = 10; // Keep in sync with stylesheet!!!
export const CONN_HEIGHT_VMIN = 5; // Keep in sync with stylesheet!!!
export const CONN_WIDTH_VMIN = 1; // Keep in sync with stylesheet!!!
export const TIMELINE_PAD_VMIN = 5;

// Keep track of the current Y only, we compute the x based on the timeline
// number each time
let currentY: number = 0;

const hstep = 7.2;

const sampleColourStr = (tlNo: number) => {
    const col = {
        h: (168 + hstep * tlNo) % 360,
        s: 5/6,
        l: 8/17,
    };

    return `hsl(${col.h.toFixed(3)} ${(col.s * 100).toFixed(3)}% ${(col.l * 100).toFixed(3)}%)`;
}

const attachStepElListeners = (step: TimeStep, el: HTMLElement) => {
  el.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    timestepConnCxMenu.hideMenu();
    forkConnCxMenu.hideMenu();
    let mask = -1;

    // Do not show the enter item if we cannot continue this step
    if (step.next != null && step.forkedTo != null) mask &= ~(1 << 2);

    timestepCxMenu.toggleMenu([e.clientX, e.clientY], step, mask);
    });
};

const attachConnElListeners = (from: TimeStep, el: HTMLElement) => {
    el.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        forkConnCxMenu.hideMenu();
        timestepCxMenu.hideMenu();
        timestepConnCxMenu.toggleMenu([e.clientX, e.clientY], from);
    });
};

const attachForkElListeners = (from: TimeStep, to: TimeStep, el: HTMLElement) => {
    el.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        timestepConnCxMenu.hideMenu();
        timestepCxMenu.hideMenu();
        forkConnCxMenu.toggleMenu([e.clientX, e.clientY], { from, to });
    });
};

const drawStep = (step: TimeStep, succeeded: boolean = false) => {
  if (currentMultiverse == null) throw "Current multiverse must not be null";

  if (maxTimelineId.value < step.tlNo) maxTimelineId.value = step.tlNo;

  const content = timestepTemplate.content.cloneNode(true) as DocumentFragment;
  const stepEl = content.querySelector<HTMLElement>(".timestep")!;

  const x = step.tlNo * (vminToPx(STEP_SIZE_VMIN) + vminToPx(TIMELINE_PAD_VMIN));
  const colStr = sampleColourStr(step.tlNo);

  stepEl.style.left = `${x}px`;
  stepEl.style.top = `${currentY}px`;
  stepEl.style.backgroundColor = colStr;
  stepEl.title = `${timeStepDisplay(step)} - ${formatter.value.format(step.instanceSave.hdnw)} hdnw`;
  stepEl.id = `timeline-${step.id}`;

  stepInfoMap.set(step.id, { pos: [x, currentY], tlNo: step.tlNo });
  timestepPan.insertElement(stepEl, [x, currentY]);

  currentY += vminToPx(STEP_SIZE_VMIN);

  // If step ID is 0 we need information about the 0th timeline
  if (step.id === 0) {
    const tlInfoEl = createTlDisplayElement(
      currentMultiverse.timelines[step.tlNo]
    );

    // Quickly add the info element to the DOM so the below rectangle is
    // accurate (at opacity: 0)

    tlInfoEl.style.opacity = "0";
    tsScrollContainer!.appendChild(tlInfoEl);

    const infoRect = tlInfoEl.getBoundingClientRect();

    tsScrollContainer!.removeChild(tlInfoEl);
    tlInfoEl.style.opacity = "1";

    const infoY = currentY
      - 2 * vminToPx(STEP_SIZE_VMIN)
      - (vminToPx(STEP_SIZE_VMIN) - infoRect.height) / 2;

    const infoX = x + (vminToPx(STEP_SIZE_VMIN) - infoRect.width) / 2;

    console.warn("infoRect.width", infoRect.width);
    console.warn("subtraction", vminToPx(STEP_SIZE_VMIN) - infoRect.width);

    tlInfoEl.style.left = `${infoX}px`;
    tlInfoEl.style.top = `${infoY}px`;

    timestepPan.insertElement(tlInfoEl, [infoX, infoY]);
  }

  const connContent =
    timestepLineConnTemplate.content.cloneNode(true) as DocumentFragment;

  const connEl = connContent.querySelector<HTMLElement>(".ts-line-con")!;

  const connX = x + vminToPx(STEP_SIZE_VMIN) / 2
    - vminToPx(CONN_WIDTH_VMIN) / 2;

  connEl.style.left = `${connX}px`;
  connEl.style.top = `${currentY}px`;
  connEl.style.backgroundColor = colStr;
  if (succeeded) {
    connEl.title = stepContDisplay(step, step.next!);
  } else {
    connEl.title = `${timeStepDisplay(step)} -> TIMELINE ${step.tlNo} END`;
  }

  timestepPan.insertElement(connEl, [connX, currentY]);

  currentY += vminToPx(CONN_HEIGHT_VMIN);

  if (!succeeded) {
    const conn2Content =
      timestepLineConnTemplate.content.cloneNode(true) as DocumentFragment;

    const conn2El = conn2Content.querySelector<HTMLElement>(".ts-line-con")!;

    conn2El.style.width = `${vminToPx(STEP_SIZE_VMIN)}px`;
    conn2El.style.height = `${vminToPx(CONN_WIDTH_VMIN)}px`;
    conn2El.style.left = `${x}px`;
    conn2El.style.top = `${currentY}px`;
    conn2El.style.backgroundColor = colStr;
    conn2El.id = `tl-${step.tlNo}-end`;
    conn2El.title = `TIMELINE ${step.tlNo} END`;

    timestepPan.insertElement(conn2El, [x, currentY]);
  }

  attachStepElListeners(step, stepEl);
  attachConnElListeners(step, connEl);
};

export const succeedStep = (step: TimeStep, successor: TimeStep) => {
  if (step.next !== successor) throw "Given successor does not succeed the given step";

  const info = stepInfoMap.get(step.id);
  if (info == null) throw "Given step was not drawn";
  const { pos: [x, sy], tlNo } = info;

  //const connY = sy + vminToPx(STEP_SIZE_VMIN) + vminToPx(CONN_HEIGHT_VMIN);
  //timestepPan.removeElementsInChunkWhere([x, connY], (e) =>
  //  e.id === `tl-${tlNo}-end`);

  // Set currentY to y of the end of the successor step
  currentY = sy + vminToPx(STEP_SIZE_VMIN) + vminToPx(CONN_HEIGHT_VMIN);

  drawStep(successor, successor.next != null);
}

// TODO: Indicate timelines above root step of each timeline
const drawFork = (
  forked: TimeStep,
  from: TimeStep,
  succeeded: boolean = false
) => {
  if (currentMultiverse == null) throw "Current multiverse must not be null";

  const lastX = from.tlNo * (vminToPx(STEP_SIZE_VMIN) + vminToPx(TIMELINE_PAD_VMIN));
  const x = forked.tlNo * (vminToPx(STEP_SIZE_VMIN) + vminToPx(TIMELINE_PAD_VMIN));

  const colStr = sampleColourStr(forked.tlNo);
  const lastColStr = sampleColourStr(from.tlNo);

  // Draw connector from old x pos to current x pos

  const connY = currentY - vminToPx(CONN_HEIGHT_VMIN) / 2
    - vminToPx(CONN_WIDTH_VMIN) / 2;

  const connX = lastX + vminToPx(STEP_SIZE_VMIN) / 2
    + vminToPx(CONN_WIDTH_VMIN) / 2;

  const conn1Content =
    timestepLineConnTemplate.content.cloneNode(true) as DocumentFragment;

  const conn1El = conn1Content.querySelector<HTMLElement>(".ts-line-con")!;

  conn1El.style.height = `${vminToPx(CONN_WIDTH_VMIN)}px`;
  conn1El.style.width = `${x - lastX}px`;
  conn1El.style.left = `${connX}px`;
  conn1El.style.top = `${connY}px`;
  conn1El.style.background = `linear-gradient(to right, ${lastColStr}, ${colStr})`;
  conn1El.title = stepForkDisplay(from, forked);

  const conn2Content =
    timestepLineConnTemplate.content.cloneNode(true) as DocumentFragment;

  const conn2El = conn2Content.querySelector<HTMLElement>(".ts-line-con")!;

  const conn2X = x + vminToPx(STEP_SIZE_VMIN) / 2
    - vminToPx(CONN_WIDTH_VMIN) / 2;

  conn2El.style.left = `${conn2X}px`;
  conn2El.style.top = `${connY}px`;
  conn2El.style.backgroundColor = colStr;
  conn2El.title = stepForkDisplay(forked, from);

  // Pollute that DOM baby!!!!
  timestepPan.insertElement(conn1El, [connX, connY]);
  timestepPan.insertElement(conn2El, [conn2X, connY]);

  attachForkElListeners(from, forked, conn1El);
  attachForkElListeners(from, forked, conn2El);

  const tlInfoEl = createTlDisplayElement(
    currentMultiverse.timelines[forked.tlNo]
  );

  // Quickly add the info element to the DOM so the below rectangle is
  // accurate (at opacity: 0)

  tlInfoEl.style.opacity = "0";
  tsScrollContainer!.appendChild(tlInfoEl);

  const infoRect = tlInfoEl.getBoundingClientRect();

  tsScrollContainer!.removeChild(tlInfoEl);
  tlInfoEl.style.opacity = "1";

  const infoY = currentY
    - 2 * vminToPx(STEP_SIZE_VMIN)
    - (vminToPx(STEP_SIZE_VMIN) - infoRect.height) / 2;

  const infoX = x + (vminToPx(STEP_SIZE_VMIN) - infoRect.width) / 2;

  console.warn("infoRect.width", infoRect.width);
  console.warn("subtraction", vminToPx(STEP_SIZE_VMIN) - infoRect.width);

  tlInfoEl.style.left = `${infoX}px`;
  tlInfoEl.style.top = `${infoY}px`;

  timestepPan.insertElement(tlInfoEl, [infoX, infoY]);

  drawStep(forked, succeeded);
};

export const drawStepTree = (root: TimeStep) => {
    // When there is a fork push the step we need to fork from to this stack
    const forkStack: { s: TimeStep, y: number }[] = [];
    let currentStep = root;
    let followFork = false;

    while (true) {
        if (followFork) {
            drawFork(currentStep.forkedTo!, currentStep, currentStep.forkedTo!.next != null);
            currentStep = currentStep.forkedTo!;
            followFork = false;
        } else {
            // Draw this step
            drawStep(currentStep, currentStep.next != null);
        }

        // If this node is forked, push it to the forkStack
        if (currentStep.forkedTo != null) forkStack.push({
            s: currentStep,
            y: currentY,
        });

        // If the next step is null then we need to continue down the top of the
        // fork stack, or break if it is empty
        if (currentStep.next == null) {
            if (forkStack.length === 0) break;

            const { s, y } = forkStack.pop()!;

            currentStep = s;
            currentY = y;
            followFork = true;
            continue;
        }

        currentStep = currentStep.next;
    }
};

export const clearDrawnSteps = () => {
    tsScrollContainer?.replaceChildren();
    currentY = 0;
}
