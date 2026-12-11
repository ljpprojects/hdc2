// TODO: proper tutorial here instead of a view with a wall of text

import { helpTemplate, viewArea } from "./elements"

export const switchToHelpView = () => {
  const view = helpTemplate.content.cloneNode(true) as ParentNode;
  viewArea.replaceChildren(view);
}