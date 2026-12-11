// Elements

import { localLoadMenu } from "./elements";
import { DEFAULT_SAVE_DATA, loadSaveData } from "./save";
import { swapToView, View } from "./view";

export const localLoadButton = document.getElementById("local-load");
export const defaultLoadButton = document.getElementById("default-load");

localLoadButton?.addEventListener("click", () => {
  localLoadMenu.showModal();
});

defaultLoadButton?.addEventListener("click", () => {
  loadSaveData(DEFAULT_SAVE_DATA);
  swapToView(View.Help);
  console.trace("Swapped to help view!");
});
