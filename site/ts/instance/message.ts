// When the Hot Dog Clicker game is in an iframe and the parent is Hot Dog
// Clicker 2, fetches are replaced with calls to window.parent.postMessage, so
// that we can intercept API calls so we can manage what is shown on the
// leaderboards, how saves are handled, etc.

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
  action: "report" | "get" | "leaderboard" | "restore" | "ident";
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

export type ErrorAbbrev = "EAUTH" | "ESNTX" | "EQURY" | "EUNKN";

export interface ServerSentWorkerData {
  success: boolean;
  error?: {
    abbrev: ErrorAbbrev;
    message: string;
  };
  results?: DBData[] | LeaderboardData[];
  ident?: string;

  isIframeResponse?: boolean;

  [name: string]: any;
}

// We need to essentially emulate the backend

const processMessage = (e: MessageEvent<ClientSentWorkerData>) => {
  switch (e.data.action) {
    case "get":
      const req = e.data as ClientSentWorkerDataGetAction;

      // TODO: implement function to manage saving

      break;
  }
}
