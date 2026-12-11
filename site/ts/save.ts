import { ClientUserSaveActionData } from "../../shared/types";
import { localLoadFileInput, localLoadMenu } from "./elements";
import { DEFAULT_SAVE_DATA as DEFAULT_INSTANCE_SAVE } from "./instance/state";
import { maxMultiverseId, Multiverse } from "./multiverse";
import { hds, multiverses, nickname, PLACEHOLDER_NICKNAME, steps } from "./state";
import { Timeline } from "./timeline";
import { maxStepId, TimeStep } from "./timestep";
import { swapToView, View } from "./view";

type HDC2SaveHeader = {
  magic: Uint8Array // 8 bytes, align 8, off 0
  saveLen: number, // 4 bytes, align 4, off 8
  headerLen: number, // 4 bytes, align 4, off 12
  checksum: Uint8Array, // 32 bytes, align 1, off 16
  epochMins: number, // Minutes since unix epoch, 4 bytes, align 4, off 48, header doesn't need to be very precise
};

export const HEADER_LEN = 64;
export const headerToBytes = (header: HDC2SaveHeader): Uint8Array => {
  const arr = new Uint8Array(HEADER_LEN);
  arr.fill(0xAA);

  const view = new DataView(arr.buffer, arr.byteOffset, arr.byteLength);

  arr.set(HDC2_00_MAGIC, 0);
  view.setUint32(8, header.saveLen); // Big endian
  view.setUint32(12, header.headerLen);
  arr.set(header.checksum, 16);
  view.setUint32(48, header.epochMins);

  return arr;
}

const decode00Header = (view: DataView, bytes: Uint8Array): HDC2SaveHeader => {
  // Everything is big endian

  const saveLen = view.getUint32(8);
  const headerLen = view.getUint32(12);
  const checksum = bytes.slice(20, 16);
  const epochMins = view.getUint32(48);

  return {
    magic: HDC2_00_MAGIC, // If we are here we already know it was this
    saveLen,
    headerLen,
    checksum,
    epochMins,
  };
}

export const headerFromBytes = (bytes: Uint8Array): HDC2SaveHeader | null => {
  if (bytes.length < 8) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const magic = bytes.slice(0, 8);

  // See if we know this magic number; if not then we have an invalid save
  if (magic.every((x, i) => x === HDC2_00_MAGIC[i]))
    return decode00Header(view, bytes);
  else return null;
};

// Magic number format:
// "HDC2" [version : u16] [rand : u16]

export const HDC2_00_MAGIC = new Uint8Array([
  0x48, 0x44, 0x43, 0x32, // "HDC2"
  0x00, 0x00, // 0.0
  0x34, 0x95 // random bytes
]);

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
export const encodeSave = async (saveData: HDC2SaveData): Promise<[Uint8Array<ArrayBuffer>, HDC2SaveHeader]> => {
  const json = JSON.stringify(saveData);

  const js = new Blob([json]).stream();
  const cs = js.pipeThrough(new CompressionStream("deflate-raw"));
  const res = new Response(cs);
  const data = await res.bytes();

  const checksum = new Uint8Array(await crypto.subtle.digest({
    name: "SHA-256"
  }, data));

  const header: HDC2SaveHeader = {
    magic: HDC2_00_MAGIC,
    saveLen: data.byteLength,
    headerLen: HEADER_LEN,
    checksum,
    epochMins: Date.now() / 1000 / 60, // ms to minutes
  };

  const bytes = new Uint8Array(data.byteLength + HEADER_LEN);

  bytes.set(headerToBytes(header));
  bytes.set(data, HEADER_LEN)

  return [bytes, header];
}

export const decodeLocalSave = async (
  bytes: Uint8Array
): Promise<HDC2SaveData> => {
  const bs = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });

  const ds = bs.pipeThrough(new DecompressionStream("deflate-raw"));
  const res = new Response(ds);
  const save = await res.json() as HDC2SaveData;

  return save;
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

  // Comb through each timestep to find the max id
  for (const ts of steps.value) {
    if (maxStepId.value < ts.id) maxStepId.value = ts.id;
  }

  // Do the same for multiverses
  for (const mv of multiverses.value) {
    if (maxMultiverseId.value < mv.id) maxMultiverseId.value = mv.id;
  }
};

export const loadLocalSave = async (bytes: Uint8Array): Promise<boolean> => {
  const header = headerFromBytes(bytes);
  if (header == null) return false; // Invalid save

  const saveBytes = bytes.slice(
    header.headerLen,
    header.headerLen + header.saveLen
  );

  const checksum = new Uint8Array(await crypto.subtle.digest({
    name: "SHA-256"
  }, saveBytes));

  // Validate checksum
  if (header.checksum.some((x, i) => x !== checksum[i])) return false;

  const save = await decodeLocalSave(saveBytes);

  loadSaveData(save);

  return true;
};

export const loadLocalSave = async (bytes: Uint8Array): Promise<boolean> => {
  const header = headerFromBytes(bytes);
  if (header == null) return false; // Invalid save

  const saveBytes = bytes.slice(
    header.headerLen,
    header.headerLen + header.saveLen
  );

  const checksum = new Uint8Array(await crypto.subtle.digest({
    name: "SHA-256"
  }, saveBytes));

  // Validate checksum
  if (header.checksum.some((x, i) => x !== checksum[i])) return false;

  const save = await decodeLocalSave(saveBytes);

  loadSaveData(save);

  return true;
};

// Placeholder fn, just populates default save for now
export const load = async () => {
  loadSaveData(DEFAULT_SAVE_DATA);
}

localLoadFileInput.addEventListener("change", async (e) => {
  // Save file was uploaded
  const file = (e.target! as HTMLInputElement).files![0];
  if (file == null) return;

  const bytes = await file.bytes();

  if (!await loadLocalSave(bytes)) {
    // TODO: error handling
    console.error("Invalid save");
    return;
  };

  localLoadMenu.close();
  swapToView(View.Help);
});
