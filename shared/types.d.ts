type SaveAction = "u.save" | "ts.save" | "tl.save" | "mv.save";
type LoadAction = "u.load" | "ts.load" | "mv.load" | "mv+tl" | "+.load" |
                  ">.load" ;

export interface ClientSentData {
  action: SaveAction | LoadAction | "leaderboard" | "restore" | "ident";
}

export interface ClientUserSaveActionData extends ClientSentData {
  action: "u.save";
  nickname: string;
  netWorth: number;
}

export interface ClientStepSaveActionData extends ClientSentData {
  action: "ts.save";
  stepId: number;
  name: string | null;
  next: number | null;
  forkedTo: number | null;
  instanceSave: string;
  instanceNetWorth: number;
  created?: number;
}

export interface ClientTimelineSaveActionData extends ClientSentData {
  action: "tl.save";
  timelineId: number;
  multiverse: number;
  name: string | null;
  root: number;
}

export interface ClientMultiverseSaveActionData extends ClientSentData {
  action: "mv.save";
  multiverseId: number;
  name: string;
}

export interface ClientUserLoadActionData extends ClientSentData {
  action: "u.load";
  nickname: string;
  netWorth: number;
}

export interface ClientStepLoadActionData extends ClientSentData {
  action: "ts.load";
  stepIds: number[];
}

// Returns a MutliverseDB at [0] and many TimelineDB after
export interface ClientMultiverseAndTimelineLoadActionData extends ClientSentData {
  action: "mv+tl.load";
  multiverseId: number[];
}

export interface ClientMultiverseLoadActionData extends ClientSentData {
  action: "mv.load";
  multiverseIds: number[];
}

export interface ClientCompoundLoadActionData extends ClientSentData {
  action: "+.load";
  loadUser: boolean;
  multiverseIds: number[];
  timelineIds: number[];
  stepIds: number[];
}

export interface ClientRuleLoadActionData extends ClientSentData {
  action: ">.load";
  loadUser: boolean;
  steps: {
    do: string,
    args?: string[]
  }[]
}

// Load user data, for each item of multiverseIds run mt+tl.load on it, flatten,
// and discard multiverse metadata, ending up with each of the user's timelines
// u.load >> [[ mv+tl.load multiverseIds ]] >> flatten >> slice 1
// UserDB[] >> (MultiverseDB | TimlineDB)[][] >> (MultiverseDB | TimlineDB)[] >> TimlineDB[]
//
// Load everything:
// u.load >> this ++ ([[ mv+tl.load multiverseIds ]] >> flatten) ++ ts.load r
//
// [{ do: "u.load" }, { do: "++", args: ["[]", "[+1]"] }, { do: "[[mv+tl.load]]", args: ["[]"] }]

export type ErrorAbbrev = "EAUTH" // Authentication
  | "ESNTX" // Syntax
  | "EQURY" // D1 query
  | "ELIMT" // Rate limit
  | "EUNKN"; // Unknown

export interface ServerSentWorkerData {
  success: boolean;
  error?: {
    abbrev: ErrorAbbrev;
    message: string;
  };
  results?: DBData[];
  ident?: string;

  isIframeResponse?: boolean;
}

export interface DBData {
  kind: "user" | "mv" | "tl" | "step" | "ldbd";
}

export interface UserDB extends DBData {
  kind: "user",
  id: string,
  nickname: string,
  net_worth: number,
  multiverseIds: number[],
};

export interface MultiverseDB extends DBData {
  kind: "mv",
  id: number,
  user: number,
  name: string
};

export interface TimelineDB extends DBData {
  kind: "tl",
  id: number,
  multiverse: number,
  name: string | null,
  root: number,
};

export interface TimestepDB extends DBData {
  kind: "step",
  id: number,
  name: string | null,
  next: number | null,
  forkedTo: number | null,
  instance_save: string,
  instance_nw: number,
  created: number
};

export interface LeaderboardData extends DBData {
  kind: "ldbd",
  nickname: string;
  net_worth: number;
  ldbd_rank: number;
};
