import { HDC2SaveData, HDC2SaveHeader } from ".";

export interface SaveConverter<Header, Save> {
  convertSaveToLatest(oldSave: Save, oldHeader: Header): HDC2SaveData;
  convertHeaderToLatest(oldHeader: Header): HDC2SaveHeader;
}

export const compareMagics = (m0: Uint8Array, m1: Uint8Array) =>
  m0.every((x, i) => x === m1[i]);
