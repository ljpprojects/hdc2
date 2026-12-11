import { mainMenuTemplate, viewArea } from "./elements";
import { encodeSave, prepareSave } from "./save";

export let localSaveButton: HTMLElement;

const scanElements = () => {
  localSaveButton = document.getElementById("local-save")!;
  localSaveButton.addEventListener("click", async () => {
    const save = prepareSave();
    const [encoded, header] = await encodeSave(save);

    const blob = new Blob([encoded], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);

    const epochMs = header.epochMins * 60 * 1000;

    const a = document.createElement('a');
    a.href = url;
    a.download = `${new Date(epochMs).toISOString()}.hdc2save`;
    a.click();

    URL.revokeObjectURL(url);
  });
};

export const switchToMainMenuView = () => {
  const view = mainMenuTemplate.content.cloneNode(true) as ParentNode;
  viewArea.replaceChildren(view);

  scanElements();
};
