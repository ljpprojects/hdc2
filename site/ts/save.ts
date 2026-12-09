import { ClientUserSaveActionData } from "../../shared/types";
import { DEFAULT_SAVE_DATA as DEFAULT_INSTANCE_SAVE } from "./instance/state";
import { Multiverse } from "./multiverse";
import { hds, IS_LITTLE_ENDIAN, multiverses, nickname, PLACEHOLDER_NICKNAME, steps } from "./state";
import { Timeline } from "./timeline";
import { TimeStep } from "./timestep";

// Magic number format:
// "HDC2" [version : u16] [rand : u16]

export const HDC2_00_MAGIC = new Uint8Array([
  0x48, 0x44, 0x43, 0x32, // "HDC2"
  0x00, 0x00, // 0.0
  0x34, 0x95 // random bytes
]);

type HDC2SaveHeader = {
  le: boolean,
  magic: Uint8Array
  len: number,
  checksum: Uint8Array,
};

export const HEADER_LEN = 64;
export const headerToBytes = (header: HDC2SaveHeader): Uint8Array => {
  const arr = new Uint8Array(HEADER_LEN);
  arr.fill(0xAA);

  let flags = 0;
  header.le ? flags |= 1 : void 0;

  const view = new DataView(arr.buffer, arr.byteOffset, arr.byteLength);

  arr.set(new Uint8Array([flags]));
  arr.set(header.magic, 8);

  view.setUint8(0, flags);

  view.setUint32(16, header.len, header.le);

  arr.set(header.checksum, 20);

  return arr;
}

export const headerFromBytes = (bytes: Uint8Array): HDC2SaveHeader => {
  const flags = bytes[0];
  const magic = bytes.slice(8, 16);

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const len = view.getUint32(16, (flags & 1) !== 0);
  const checksum = bytes.slice(20, 52);

  return {
    le: (flags & 1) !== 0,
    magic,
    len,
    checksum
  };
};

export type HDC2SaveData = {
  nickname: string,
  netWorth: number,
  hds: number,
  multiverses: Multiverse[],
  steps: TimeStep[],
};

export const DEFAULT_ROOT_STEP: Readonly<TimeStep> = Object.freeze({
  id: 0,
  creationTime: Date.now(),
  instanceSave: structuredClone(DEFAULT_INSTANCE_SAVE),
  name: null,
  next: null,
  forkedTo: null,
  tlNo: 0
});

export const DEFAULT_TIMELINE: Readonly<Timeline> = Object.freeze({
  id: 0,
  name: null,
  rootStep: structuredClone(DEFAULT_ROOT_STEP),
});

export const DEFAULT_MULTIVERSE: Readonly<Multiverse> = Object.freeze({
  id: 0,
  name: "lmnopoverse",
  timelines: [structuredClone(DEFAULT_TIMELINE)],
});

export const DEFAULT_SAVE_DATA: Readonly<HDC2SaveData> = Object.freeze({
  nickname: PLACEHOLDER_NICKNAME,
  netWorth: 0,
  hds: 0,
  multiverses: [DEFAULT_MULTIVERSE],
  steps: [structuredClone(DEFAULT_ROOT_STEP)],
});

// Used for saving to file
export const encodeSave = async (saveData: HDC2SaveData): Promise<Uint8Array> => {
  const json = JSON.stringify(saveData);

  const js = new Blob([json]).stream();
  const cs = js.pipeThrough(new CompressionStream("deflate"));
  const res = new Response(cs);
  const data = await res.bytes();

  const checksum = new Uint8Array(await crypto.subtle.digest({
    name: "SHA512"
  }, data));

  const header: HDC2SaveHeader = {
    le: IS_LITTLE_ENDIAN,
    magic: HDC2_00_MAGIC,
    checksum,

  };

  const bytes = new Uint8Array(data.byteLength + HEADER_LEN);

  bytes.set(headerToBytes(header));
  bytes.set(data, HEADER_LEN)

  return bytes;
}

export const prepareSave = (): HDC2SaveData => ({
  nickname: nickname.value,
  netWorth: 0, // TODO: net worth calculations
  hds: hds.value,
  multiverses: multiverses.value,
  steps: steps.value,
})

export const loadSaveData = (save: HDC2SaveData) => {
  hds.value = save.hds;
  multiverses.value = save.multiverses;
  steps.value = save.steps;
  nickname.value = save.nickname;
};

export const loadLocal = () => { };

// Placeholder fn, just populates default save for now
export const load = async () => {
  loadSaveData(DEFAULT_SAVE_DATA);
}
