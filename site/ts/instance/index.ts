import { ClientSentWorkerData, processMessage, ServerSentWorkerData } from "./message";
import { SharedMutable } from "../SharedMutable";
import { currentTimestep } from "../state";

export const instanceUrl = new SharedMutable("https://dev.hdc.ljpprojects.org");

export const processResponse = (r: ServerSentWorkerData): ServerSentWorkerData => {
  r.isIframeResponse = true;
  r.controller = "hdc2.ljpprojects.org:HDC2";
  r.controllerState = r.controllerState ?? "LIVE";
  if (currentTimestep != null) r.ident = `%instance-${currentTimestep.id}`;
  return r;
}

export const messageListener = (e: MessageEvent<ClientSentWorkerData>) => {
  const res = processMessage(e);

  res.isIframeResponse = true;
  res.controller = "hdc2.ljpprojects.org:HDC2";

  if (!res.success) {
    console.error("Sending failure to instance", res);
  } else {
    console.trace("Sending success to instance", res);
  }

  e.source!.postMessage(res, {
    targetOrigin: "*",
  });
};
