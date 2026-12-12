import { HDC2_01_MAGIC, HDC2SaveHeader } from ".";

export const decode01Header = (view: DataView, bytes: Uint8Array): HDC2SaveHeader => {
  // Everything is big endian

  const saveLen = view.getUint32(8);
  const headerLen = view.getUint32(12);
  const checksum = bytes.slice(20, 16);
  const epochMins = view.getUint32(48);

  return {
    magic: HDC2_01_MAGIC, // If we are here we already know it was this
    saveLen,
    headerLen,
    checksum,
    epochMins,
  };
};