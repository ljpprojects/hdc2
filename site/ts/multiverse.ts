import { ContextMenu } from "./ctxmenu";
import { deleteMvActionButton, multiversesViewTemplate, multiverseTemplate, mvEditNicknameActionButton, newMvActionButton, viewArea, multiverseEnterActionButton } from "./elements";
import { Pannable } from "./pannable";
import { DEFAULT_TIMELINE } from "./save";
import { currentMultiverse, enterMultiverse, multiverses } from "./state";
import { Timeline } from "./timeline";
import { countStepsNonLinear, switchToTimestepsView } from "./timestep";
import { swapToView, View, vminToPx } from "./view";

export type Multiverse = {
  id: number,
  name: string,
  timelines: Timeline[],
};

// Formula is 30 * sqrt(nm/l), the result is in vmins
/**
 *
 * @param minSteps The number of steps in the smallest multiverse
 * @param maxSteps The number of steps in the largest multiverse
 * @param steps The number of steps in the multiverse to find the width of
 * @returns The radius of the multiverse when drawn, in vmins
 */
export const getMultiverseDrawRadius =
  (minSteps: number, maxSteps: number, steps: number) =>
    30 * Math.sqrt(Math.max(steps, 1) * maxSteps / Math.max(minSteps, 1));

const multiverseCxMenu = new ContextMenu<Multiverse | null>([
  newMvActionButton,
  deleteMvActionButton,
  mvEditNicknameActionButton,
  multiverseEnterActionButton,
], "mv-ctxmenu");

// Might be null, make sure to set when switching to the multiverse view
export let multiverseArea = document.getElementById("multiverses-area");
export let multiverseScrollContainer
  = document.getElementById("mv-scroll-container");

const scanArea = () => {
  multiverseArea = document.getElementById("multiverses-area");

  multiverseArea?.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    console.trace("Context menu shown from area element");
    multiverseCxMenu.showMenu([e.clientX, e.clientY], null, 1);
  });

  if (multiverseArea) multiverseArea.onpointerdown = (e) => {
    if (e.buttons !== 1) return;
    multiverseCxMenu.hideMenu();
  };
};

const MULTIVERSE_GAP_VMIN = 2.5;
const ANGLE_INCREMENT = 180 * (3 - Math.sqrt(5)); // Golden angle (x1.5)

let savedView: ParentNode | null = null;
let lastRadius: number | null = null;
let lastAngle = 0;

/**
 * Calculates the minimum distance from the origin to the centre of a circle
 * with radius r such that it doesn't overlap with the other given circle.
 *
 * I have found this expression, which yields the minimum distance (d₂):
 *
 * ```text
 *                  ┌──────────────────────────────┐
 * d₂ = d₁cos(θ) + \|(r₁ + r₂)² - d₁² + (d₁cos(θ))²
 * ```
 *
 * LaTeX: d_{1}\cos\left(\theta\right)+\sqrt{\left(r_{1}+r_{2}\right)^{2}-d_{1}^{2}+\left(d_{1}\cos\left(\theta\right)\right)^{2}}
 *
 * Fuck you it uses that one I don't care what complaints you have with it.
 *
 * If you want to play around with it in Desmos, here is a link:
 *
 * https://www.desmos.com/calculator/5vbosmehxx. For the third circle, it does
 * not check against the first (origin) circle when finding the minimum
 * distance, as it only ensures it doesnt overlap the second circle..
 *
 * (Note that theta corresponds to the a parameter)
 *
 * @param a The angle between the two circles, in radians
 * @param r1 The radius of the circle to find the minimum required distance
 * @param r2 The radius of the circle we are ensuring not to overlap
 * @param d1 The distance of the circle we are ensuring not to overlap from the origin, in pixels
 */
export const minDistFromOrigin = (
  a: number,
  r1: number,
  r2: number,
  d1: number
) => {
  //                  ┌──────────────────────────────┐
  // d₂ = d₁cos(θ) + \|(r₁ + r₂)² - d₁² + (d₁cos(θ))²
  const d1CosA = d1 * Math.cos(a);
  const d1CosASquared = Math.pow(d1CosA, 2);
  const r1PlusR2Squared = Math.pow(r1 + r2, 2);
  const d1Squared = Math.pow(d1, 2);

  return d1CosA + Math.sqrt(r1PlusR2Squared - d1Squared + d1CosASquared);
}

// Keep a track of the circles we have drawn
// We only need to check circles for minDistFromOrigin if the angle is within
// 180 degrees of the current one (and obviously the circle at the origin, 0,0)
let drawnCircles: { d: number, r: number, theta: number }[] = [];

const attachMvElListeners = (mv: Multiverse, el: HTMLElement) => {
  el.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.trace("Context menu shown from multiverse element");
    multiverseCxMenu.showMenu([e.clientX, e.clientY], mv);
  }, { capture: true });
};

export const drawMultiverse = (mv: Multiverse, radiusPx: number, angleDeg: number): HTMLElement => {
  if (multiverseScrollContainer == null) throw "Scroll container must not be null";

  console.trace("r-theta", radiusPx, angleDeg);

  const angleRad = angleDeg * (Math.PI / 180);

  let checkedCircles = [];
  for (const c of drawnCircles) {
    if (Math.abs(c.theta - angleDeg) >= 180 && c.d !== 0) continue;
    checkedCircles.push(c);
  }

  // Calculate the minimum distance required for this circle to not overlap each
  // other circle
  let minDist = 0;
  for (const { d, r, theta } of checkedCircles) {
    const m = minDistFromOrigin((angleDeg - theta) * (Math.PI / 180), radiusPx, r, d);
    if (Number.isNaN(m)) continue;
    if (m > minDist) minDist = m;
  }

  // Add a gap so no circles touch each other
  const d = minDist + (checkedCircles.length > 0 ? vminToPx(MULTIVERSE_GAP_VMIN) : 0);

  // Don't worry this code is good it was written by ME, Toby Fox's 827th
  // biggest global fan (according to Spotify in my 2026 wrapped)
  // Also I listened for 62024 minutes and I started using Spotify in April
  // Not to brag but that puts me in the top 2% of all Spotify users
  // It just says "wow wow wow wow"
  // Now I have to get 100000 minutes in 2027

  const x = d * Math.sin(angleRad) - radiusPx;
  const y = -(d * Math.cos(angleRad)) - radiusPx; // A y of -2 means we need top: 2px, and vice versa

  console.log(minDist, checkedCircles.length > 0 ? vminToPx(MULTIVERSE_GAP_VMIN) : 0, d, Math.sin(angleRad), d * Math.sin(angleRad));

  const content = multiverseTemplate.content.cloneNode(true) as ParentNode;
  const el = content.querySelector<HTMLElement>(".multiverse")!;

  el.style.width = `${2 * radiusPx}px`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.id = `multiverse-${mv.id}`;

  multiverseScrollContainer.appendChild(el);
  drawnCircles.push({ d, r: radiusPx, theta: angleDeg });

  attachMvElListeners(mv, el);

  return el;
}

// @ts-ignore
window.drawMultiverse = drawMultiverse;

export const drawMultiverses = () => {
  console.trace(multiverses.value);
  const counts = multiverses.value.map((mv) => countStepsNonLinear(mv.timelines[0].rootStep));
  const min = counts.reduce((min, c) => Math.min(min, c), Infinity);
  const max = counts.reduce((max, c) => Math.max(max, c), -Infinity);

  for (const [i, mv] of multiverses.value.entries()) {
    const n = counts[i];
    let radiusPx = vminToPx(getMultiverseDrawRadius(min, max, n));
    const angle = (lastAngle + ANGLE_INCREMENT) % 360;
    const el = drawMultiverse(mv, radiusPx, angle);
    lastAngle = angle;
    el.title = mv.name;
  }
}

let lastMultiverseId = 0;

export const createMultiverse = () => {
  const mv: Multiverse = {
    id: ++lastMultiverseId,
    name: "New multiverse",
    timelines: [DEFAULT_TIMELINE]
  };

  multiverses.value.push(mv);

  const counts = multiverses.value.map((mv) => countStepsNonLinear(mv.timelines[0]?.rootStep));
  const min = counts.reduce((min, c) => Math.min(min, c), Infinity);
  const max = counts.reduce((max, c) => Math.max(max, c), -Infinity);

  console.log("min-max", min, max);

  const n = 0;
  const radiusPx = vminToPx(getMultiverseDrawRadius(min, max, n));
  const angle = (lastAngle + ANGLE_INCREMENT) % 360;
  const el = drawMultiverse(mv, radiusPx, angle);
  lastAngle = angle;
  console.log("angle", angle);
  el.title = mv.name;
}

newMvActionButton.addEventListener("click", () => createMultiverse());

export let multiversePan: Pannable;

export const switchToMultiverseView = () => {
  if (savedView != null) {
    console.trace("Using saved view")
    viewArea.replaceChildren(...savedView.childNodes);
    multiverseScrollContainer = viewArea.querySelector("#mv-scroll-container")!;

    for (const mv of multiverses.value) {
      const el = viewArea.querySelector<HTMLElement>(`#multiverse-${mv.id}`)!;

      // Cloning the nodes does not clone event listeners, so we need to add
      // them back
      attachMvElListeners(mv, el);
    }

    scanArea();

    multiversePan = new Pannable(multiverseScrollContainer, {
      interact: multiverseArea!,
    });

    return;
  }

  const view = multiversesViewTemplate.content.cloneNode(true) as ParentNode;

  multiverseScrollContainer = view.querySelector("#mv-scroll-container")!;

  drawMultiverses();

  viewArea.replaceChildren(view);

  scanArea();
  multiversePan = new Pannable(multiverseScrollContainer, {
    interact: multiverseArea!,
  });

  multiverseEnterActionButton.onclick = () => {
    const ctx = multiverseCxMenu.ctx;
    console.trace(ctx);
    if (ctx == null) return;

    enterMultiverse(ctx);
  };
};

export const exitMultiverseView = () => {
  console.trace("Running destructor")
  savedView = viewArea.cloneNode(true) as ParentNode;
  multiverseCxMenu.hideMenu();
}
