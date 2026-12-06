import {currentTimestep} from "../state";
import {multiversesViewTemplate, viewArea} from "../elements";
import {multiverseScrollContainer} from "../multiverse";
import {instanceUrl, processResponse} from "./index";

let savedViews = new Map<number, ParentNode>();

export const switchToInstanceView = () => {
    if (currentTimestep == null) throw "Current timestep must not be null";

    const savedView = savedViews.get(currentTimestep.id);
    if (savedView != null) {
        viewArea.replaceChildren(savedView);
        return;
    }

    const view = multiversesViewTemplate.content.cloneNode(true) as ParentNode;
    const frame = view.querySelector<HTMLIFrameElement>("#instance-frame")!;
    console.trace("F", frame);
    frame.src = instanceUrl.value;

    viewArea.replaceChildren(view);
}

export const exitInstanceView = () => {
    if (currentTimestep == null) throw "Current timestep must not be null";
    console.trace("Running destructor")
    savedViews.set(currentTimestep.id, viewArea.cloneNode(true) as ParentNode);
}
