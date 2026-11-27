import { ContextMenu } from "./ctxmenu";
import { multiversesViewTemplate, multiverseTemplate, viewArea } from "./elements";
import { scanPannables } from "./pannable";
import { Timeline } from "./timeline";

export type Multiverse = {
  // The very root step is the 0th timeline's root
  timelines: Timeline[],
  name: string,
  id: Uint8Array, // 8 byte ID for the timeline
};

// Formula is 30 * sqrt(nm/l), the result is in vmins
export const getMultiverseDrawWidth =
  (minSteps: number, maxSteps: number, steps: number) =>
    30 * Math.sqrt(steps * maxSteps / minSteps);

const multiverseCxMenu = new ContextMenu([
  document.getElementById("new-mv")!,
  document.getElementById("delete-mv")!,
  document.getElementById("mv-editnickname")!
], "mv-ctxmenu");

// Might be null, make sure to set when switching to the multiverse view
export let multiverseArea = document.getElementById("multiverses-area");

const scanArea = () => {
  multiverseArea = document.getElementById("multiverses-area");

  if (multiverseArea) multiverseArea.oncontextmenu = (e) => {
    e.preventDefault();
    console.trace("Context menu shown from area element");
    multiverseCxMenu.showMenu([e.clientX, e.clientY], 1);
  };

  for (const el of document.getElementsByClassName("multiverse")) {
    (el as HTMLElement).addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.trace("Context menu shown from multiverse element");
      multiverseCxMenu.showMenu([e.clientX, e.clientY]);
    }, { capture: true });
  };

  if (multiverseArea) multiverseArea.onpointerdown = (e) => {
    if (e.buttons !== 1) return;
    multiverseCxMenu.hideMenu();
  };
};

let savedView: ParentNode | null = null;

export const switchToMultiverseView = () => {
  if (savedView != null) {
    console.trace("Using saved view")
    viewArea.replaceChildren(...savedView.childNodes);
    scanArea();
    scanPannables();
    return;
  }

  const view = multiversesViewTemplate.content.cloneNode(true) as ParentNode;

  // Populate the view with a placeholder multiverse
  const container = view.querySelector("#mv-scroll-container")!;
  const mv = multiverseTemplate.content.cloneNode(true) as HTMLElement;
  container.appendChild(mv);

  viewArea.replaceChildren(view);

  scanArea();
  scanPannables();
};

export const exitMultiverseView = () => {
  console.trace("Running destructor")
  savedView = viewArea.cloneNode(true) as ParentNode;
  multiverseCxMenu.hideMenu();
}
