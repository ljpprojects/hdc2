import { ClientUserSaveActionData } from "../../../shared/types";
import { localLoadFileInput, localLoadMenu } from "../elements";
import { DEFAULT_SAVE_DATA as DEFAULT_INSTANCE_SAVE } from "../instance/state";
import { maxMultiverseId, Multiverse } from "../multiverse";
import { getPlaytimeMs, hds, multiverses, nickname, PLACEHOLDER_NICKNAME, playtime, steps } from "../state";
import { Timeline } from "../timeline";
import { maxStepId, TimeStep } from "../timestep";
import { swapToView, View } from "../view";
import { decode01Header } from "./01";
import { compareMagics } from "./conversion";

// Magic number format:
// "HDC2" [version : u16] [rand : u16]
//
// Compatibility categories:
//
// FUCK THIS BULLSHIT
//   This save version was never used in prod and it was deemed easier to just
//   pretend this save version never happened than to perform any conversion.
//
// USER TRANSITION NEEDED
//   The transition needs to be mediated by the user as there is no clear single
//   way to automatically do the conversion (e.g. the HDC1 v2 to v3 save
//   conversion, where generators had changed and their values did not map 1:1)
//
// NON-TRIVIAL CONVERSION NEEDED
//   A reasonable automatic conversion is available and needed, but that
//   conversion is not trivial (e.g. conversion may require changing critical
//   element metadata, like unique IDs)
//
// TRIVIAL CONVERSION NEEDED
//   A reasonable automatic conversion is available and needed, and that
//   conversion is trivial (e.g. conversion involves modifying existing
//   metadata, or some metadata is removed, or new metadata is added).

export const HDC2_00_MAGIC = new Uint8Array([
  0x48, 0x44, 0x43, 0x32, // "HDC2"
  0x00, 0x00, // 0.0
  0x34, 0x95 // random bytes
]);

// Changes from 0.0 saves:
// - Add playtime tracking
// - Add magic number to the save data too (0.0 has it only in the header)
// - Switch creationTime of steps to playtime (0.0 uses UNIX timestamps)
// - Ensure that each step has a unique ID at global scope (0.0 is mv scope uniqueness)
//
// Compatibility with 0.0: FUCK THIS BULLSHIT (I rage quit)
export const HDC2_01_MAGIC = new Uint8Array([
  0x48, 0x44, 0x43, 0x32, // "HDC2"
  0x00, 0x01, // 0.1
  0xf9, 0xc0 // random bytes
]);

// The time the page was loaded, using a monotonic clock
export let loadTime: number;

export type HDC2SaveHeader = {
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

  arr.set(HDC2_01_MAGIC, 0);
  view.setUint32(8, header.saveLen); // Big endian
  view.setUint32(12, header.headerLen);
  arr.set(header.checksum, 16);
  view.setUint32(48, header.epochMins);

  return arr;
}

export type HDC2SaveData = {
  magic: Uint8Array,
  nickname: string,
  netWorth: number,
  hds: number,
  multiverses: Multiverse[],
  steps: TimeStep[],
  playtime: number, // Playtime for the user in ms
};

export const DEFAULT_ROOT_STEP: Readonly<TimeStep> = Object.freeze({
  id: 0,
  creationTime: 0,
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
  magic: HDC2_01_MAGIC,
  nickname: PLACEHOLDER_NICKNAME,
  netWorth: 0,
  hds: 0,
  multiverses: [DEFAULT_MULTIVERSE],
  steps: [structuredClone(DEFAULT_ROOT_STEP)],
  playtime: 0,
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
    magic: HDC2_01_MAGIC,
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

export const decodeGenericLocalSave = async <S>(
  bytes: Uint8Array
): Promise<S> => {
  const bs = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });

  const ds = bs.pipeThrough(new DecompressionStream("deflate-raw"));
  const res = new Response(ds);
  const save = await res.json() as S;

  return save;
}

export const prepareSave = (): HDC2SaveData => ({
  magic: HDC2_01_MAGIC,
  nickname: nickname.value,
  netWorth: 0, // TODO: net worth calculations
  hds: hds.value,
  multiverses: multiverses.value,
  steps: steps.value,
  playtime: getPlaytimeMs(),
})

export const loadSaveData = (save: HDC2SaveData) => {
  hds.value = save.hds;
  multiverses.value = save.multiverses;
  steps.value = save.steps;
  nickname.value = save.nickname;

  // Playtime spent with a save not loaded also counts, ensure it is added to
  // the counter
  getPlaytimeMs();
  playtime.value += save.playtime;

  // Comb through each timestep to find the max id
  for (const ts of steps.value) {
    if (ts == null) continue; // This is possible after 0.0 => 0.1 conversion
    if (maxStepId.value < ts.id) maxStepId.value = ts.id;
  }

  // Do the same for multiverses
  for (const mv of multiverses.value) {
    if (maxMultiverseId.value < mv.id) maxMultiverseId.value = mv.id;
  }
};

export const loadLocalSave = async (bytes: Uint8Array): Promise<boolean> => {
  if (bytes.length < 8) return false;

  const magic = bytes.slice(0, 8);

  let save: HDC2SaveData;

  if (compareMagics(magic, HDC2_00_MAGIC)) {
    throw "This save version never happened.";
  } else if (compareMagics(magic, HDC2_01_MAGIC)) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const header = decode01Header(view, bytes);

    const saveBytes = bytes.slice(
      header.headerLen,
      header.headerLen + header.saveLen
    );

    const checksum = new Uint8Array(await crypto.subtle.digest({
      name: "SHA-256"
    }, saveBytes));

    // Validate checksum
    if (header.checksum.some((x, i) => x !== checksum[i])) return false;

    save = await decodeGenericLocalSave<HDC2SaveData>(saveBytes);
  } else return false;

  loadSaveData(save);

  loadTime = performance.now();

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
