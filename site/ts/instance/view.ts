import { currentTimestep } from "../state";
import { instanceViewTemplate, viewArea } from "../elements";
import { instanceUrl } from "./index";

let savedViews = new Map<number, ParentNode>();

export const switchToInstanceView = () => {
    if (currentTimestep == null) throw "Current timestep must not be null";

    const savedView = savedViews.get(currentTimestep.id);
    if (savedView != null) {
        viewArea.replaceChildren(savedView);
        return;
    }

    const view = instanceViewTemplate.content.cloneNode(true) as ParentNode;
    const frame = view.querySelector<HTMLIFrameElement>("#instance-frame")!;
    frame.src = instanceUrl.value;

    viewArea.replaceChildren(...view.children);
}

export const exitInstanceView = () => {
    if (currentTimestep == null) throw "Current timestep must not be null";
    savedViews.set(currentTimestep.id, viewArea.cloneNode(true) as ParentNode);
}
