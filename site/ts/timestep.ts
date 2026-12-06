import {
    deleteTsActionButton, forkTsActionButton, isolateTlActionButton,
    timelinesViewTemplate, timestepEnterActionButton,
    timestepLineConnTemplate,
    timestepTemplate, tsEditNicknameActionButton,
    viewArea
} from "./elements";
import { HDCSaveData } from "./instance/state";
import { ChunkedPannable } from "./pannable";
import {currentMultiverse, enterTimestep} from "./state";
import { vminToPx } from "./view";
import {ContextMenu} from "./ctxmenu";

// A timestep can be represented just as a save of an instance, with some other
// metadata
export type TimeStep = {
    id: number,
    name: string | null,

    next: TimeStep | null,
    forkedTo: TimeStep | null,

    instanceSave: HDCSaveData,
    creationTime: number, // UNIX timestamp (in ms)
};

export const timeStepDisplay = (s: TimeStep) => s.name != null
    ? `${s.name} (${s.id.toString(16)})`
    : s.id.toString(16)

export const stepForkDisplay = (f: TimeStep, t: TimeStep) =>
    `${timeStepDisplay(f)} => ${timeStepDisplay(t)}`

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

// Might be null, rescan when switching to this view!!!
export let timelinesArea: HTMLElement | null = null;
export let tsScrollContainer: HTMLElement | null = null;

let timestepPan: ChunkedPannable;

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

    const savedView = savedViews.get(currentMultiverse.id);
    if (savedView != null) {
        console.trace("Using saved view")
        viewArea.replaceChildren(...savedView.childNodes);

        scanTsElements();

        return;
    }

    const view = timelinesViewTemplate.content.cloneNode(true) as ParentNode;
    viewArea.replaceChildren(view);

    scanTsElements();

    console.trace("Drawing from", rootestRoot);
    drawStepTree(rootestRoot);
    timestepPan.pan = [0, 0];
}

export const exitTimestepsView = () => {
    if (currentMultiverse == null) return;
    console.trace("Saving view (timesteps)");
    savedViews.set(currentMultiverse.id, viewArea.cloneNode(true) as ParentNode);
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
        h: (348 + hstep * tlNo) % 360,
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
        timestepCxMenu.toggleMenu([e.clientX, e.clientY], step);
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

const drawStep = (step: TimeStep, tlNo: number, succeeded: boolean = false) => {
    if (tsScrollContainer == null) throw "tsScrollContainer is null";

    const content = timestepTemplate.content.cloneNode(true) as DocumentFragment;
    const stepEl = content.querySelector<HTMLElement>(".timestep")!;

    const x = tlNo * (vminToPx(STEP_SIZE_VMIN) + vminToPx(TIMELINE_PAD_VMIN));
    const colStr = sampleColourStr(tlNo);

    stepEl.style.left = `${x}px`;
    stepEl.style.top = `${currentY}px`;
    stepEl.style.backgroundColor = colStr;
    stepEl.title = timeStepDisplay(step);
    stepEl.id = `timeline-${step.id}`;

    timestepPan.insertElement(stepEl, [x, currentY]);

    currentY += vminToPx(STEP_SIZE_VMIN);

    const connContent =
        timestepLineConnTemplate.content.cloneNode(true) as DocumentFragment;

    const connEl = connContent.querySelector<HTMLElement>(".ts-line-con")!;

    const connX = x + vminToPx(STEP_SIZE_VMIN) / 2
        - vminToPx(CONN_WIDTH_VMIN) / 2;

    connEl.style.left = `${connX}px`;
    connEl.style.top = `${currentY}px`;
    connEl.style.backgroundColor = colStr;
    connEl.title = timeStepDisplay(step);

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
        conn2El.title = "TIMELINE END";

        timestepPan.insertElement(conn2El, [x, currentY]);
    }

    attachStepElListeners(step, stepEl);
    attachConnElListeners(step, connEl);
};

const drawFork = (
    forked: TimeStep,
    from: TimeStep,
    fromTlNo: number,
    nextTlNo: number,
    succeeded: boolean = false
) => {
    if (tsScrollContainer == null) throw "tsScrollContainer is null";

    const lastX = fromTlNo * (vminToPx(STEP_SIZE_VMIN) + vminToPx(TIMELINE_PAD_VMIN));
    const x = nextTlNo * (vminToPx(STEP_SIZE_VMIN) + vminToPx(TIMELINE_PAD_VMIN));

    const colStr = sampleColourStr(nextTlNo);
    const lastColStr = sampleColourStr(fromTlNo);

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
    conn1El.title = stepForkDisplay(forked, from);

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

    drawStep(forked, nextTlNo, succeeded);
};

export const drawStepTree = (root: TimeStep) => {
    // When there is a fork push the step we need to fork from to this stack
    const forkStack: { s: TimeStep, y: number, tlNo: number, fromTl: number }[] = [];
    let currentStep = root;
    let followFork = false;
    let curTlNo = 0;
    let fromTlNo = 0;
    let maxTlNo = 0;

    while (true) {
        if (followFork) {
            console.error("c", curTlNo, "f", fromTlNo, "m", maxTlNo);
            drawFork(currentStep.forkedTo!, currentStep, fromTlNo, curTlNo, currentStep.next != null);
            currentStep = currentStep.forkedTo!;
            followFork = false;
        } else {
            // Draw this step
            drawStep(currentStep, curTlNo, currentStep.next != null);
        }

        // If this node is forked, push it to the forkStack
        if (currentStep.forkedTo != null) forkStack.push({
            s: currentStep,
            y: currentY,
            tlNo: ++maxTlNo,
            fromTl: curTlNo
        });

        // If the next step is null then we need to continue down the top of the
        // fork stack, or break if it is empty
        if (currentStep.next == null) {
            if (forkStack.length === 0) break;

            const { s, y, tlNo, fromTl } = forkStack.pop()!;

            currentStep = s;
            currentY = y;
            curTlNo = tlNo;
            fromTlNo = fromTl;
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
