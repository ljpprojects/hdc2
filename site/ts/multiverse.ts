import { ContextMenu } from "./ctxmenu";
import { multiversesViewTemplate, multiverseTemplate, viewArea } from "./elements";
import { Pannable } from "./pannable";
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
export let multiverseScrollContainer
  = document.getElementById("mv-scroll-container");

export let multiversePan: Pannable;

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
    multiverseScrollContainer = viewArea.querySelector("#mv-scroll-container")!;

    scanArea();
    multiversePan = new Pannable(multiverseArea!, {
      interact: multiverseScrollContainer,
    });

    return;
  }

  const view = multiversesViewTemplate.content.cloneNode(true) as ParentNode;

  // Populate the view with a placeholder multiverse
  multiverseScrollContainer = view.querySelector("#mv-scroll-container")!;
  const mv = multiverseTemplate.content.cloneNode(true) as HTMLElement;
  multiverseScrollContainer.appendChild(mv);

  viewArea.replaceChildren(view);

  scanArea();
  multiversePan = new Pannable(multiverseArea!, {
    interact: multiverseScrollContainer,
  });
};

export const exitMultiverseView = () => {
  console.trace("Running destructor")
  savedView = viewArea.cloneNode(true) as ParentNode;
  multiverseCxMenu.hideMenu();
}
