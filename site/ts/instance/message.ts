// When the Hot Dog Clicker game is in an iframe and the parent is Hot Dog
// Clicker 2, fetches are replaced with calls to window.parent.postMessage, so
// that we can intercept API calls so we can manage what is shown on the
// leaderboards, how saves are handled, etc.

import { decodeSaveData } from "./state";
import { currentTimestep } from "../state";

// Try to keep these the same as in the HDC source

export type DBDataFull = {
  identifier: string;
  encoded_save: string;
  nickname: string;
  net_worth: string;
};

export type DBData = {
  encoded_save: string;
  nickname: string;
  net_worth: string;
};

export type LeaderboardData = {
  nickname: string;
  net_worth: number;
  ldbd_rank: number;
};

export interface ClientSentWorkerData {
  action: "report" | "get" | "leaderboard" | "restore" | "ident" | "ping";
}

export interface ClientSentWorkerDataReportAction extends ClientSentWorkerData {
  action: "report";
  encodedSaveData: string;
  nickname: string;
  netWorth: number;
}

export interface ClientSentWorkerDataLeaderboardAction
  extends ClientSentWorkerData {
  action: "leaderboard";
}

export interface ClientSentWorkerDataGetAction extends ClientSentWorkerData {
  action: "get";
}

export interface ClientSentWorkerDataIdentAction extends ClientSentWorkerData {
  action: "ident";
}

export interface ClientSentWorkerDataRestoreAction
  extends ClientSentWorkerData {
  action: "restore";
  oldIdentifier: string;
}

export type ErrorAbbrev = "EAUTH"
  | "ESNTX"
  | "EQURY"
  | "ECNOS"
  | "ECINV"
  | "EUNKN";

export interface ServerSentWorkerData {
  success: boolean;
  error?: {
    abbrev: ErrorAbbrev;
    message: string;
  };
  results?: DBData[] | LeaderboardData[];
  ident?: string;

  isIframeResponse?: boolean;
  controller?: string;

  controllerState?: "LIVE" | "DISCONNECT" | "CONNECT";

  [name: string]: any;
}

// We need to essentially emulate the backend

export const processMessage = (e: MessageEvent<ClientSentWorkerData>): ServerSentWorkerData => {
  const req = e.data;
  console.trace("Received message", req);

  switch (req.action) {
    case "ping":
      return {
        success: true,
      };
    case "get":
      if (currentTimestep == null) return {
        success: false,
        error: {
          abbrev: "ECINV",
          message: "Invalid state in controller (HDC2); currentTimestep must not be null"
        }
      };

      return {
        success: true,
      };
    case "report":
      console.warn((req as ClientSentWorkerDataReportAction).encodedSaveData);

      if (currentTimestep == null) return {
        success: false,
        error: {
          abbrev: "ECINV",
          message: "Invalid state in controller (HDC2); instanceStep must not be null"
        }
      };

      const reportReq = req as ClientSentWorkerDataReportAction;
      currentTimestep.instanceSave = decodeSaveData(reportReq.encodedSaveData);

      return {
        success: true,
      };
  }

  console.error(`Not implemented yet: ${JSON.stringify(req)}`);

  return {
    success: false,
    error: {
      abbrev: "ECNOS",
      message: `Not implemented yet: ${JSON.stringify(req)}`
    }
  };
}
