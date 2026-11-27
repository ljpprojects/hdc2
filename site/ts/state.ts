import { Multiverse } from "./multiverse";
import { clearDrawnSteps, drawStepTree, TimeStep } from "./timestep";

export let multiverses: Multiverse[] = [];
export let currentMultiverse = -1;

export let steps: TimeStep[] = [];

export let testModeEnabled = false;

// @ts-ignore
window.enableTestMode = () => {
  testModeEnabled = true;
}

// @ts-ignore
window.disableTestMode = () => {
  testModeEnabled = false;
}

// @ts-ignore
window.toggleTestMode = () => {
  testModeEnabled = !testModeEnabled;
}

// Add two u72s (as 9-byte Uint8Arrays) into a u72 (new array)
const u72AddLe = (b9Lhs: Uint8Array, b9Rhs: Uint8Array): Uint8Array => {
  const result = new Uint8Array(9);
  let carry = 0;

  for (let i = 0; i < 9; i++) {
    const sum = b9Lhs[i] + b9Rhs[i] + carry;
    result[i] = sum & 0xff;
    carry = sum >> 8;
  }

  return result;
}

/**
 * Take a number and convert it to a new u72 (as a 9-byte Uint8Array),
 * truncating fractional parts.
 * @param n The number
 */
const numberToU72 = (n: number): Uint8Array => {
  const result = new Uint8Array(9);
  n = Math.trunc(n);

  for (let i = 0; i < 9; i++) {
    result[i] = n & 0xff;
    n >>= 8;
  }

  return result;
}

// @ts-ignore
window.populateDummySteps = (count: number, forkTemp: number) => {
  clearDrawnSteps();

  const root: TimeStep = steps[0] = {
    next: null,
    forkedTo: null,
    creationTime: 0,
    id: numberToU72(0).toBase64(),
    instanceSave: {
      encoded_save: "",
      nickname: "<not given>",
      net_worth: "0",
    }
  };

  for (let i = 1, cs = root; i < count; i++) {
    const id = Uint8Array.fromBase64(cs.id);

    if (Math.random() <= forkTemp && i + 1 < count) {
      cs.forkedTo = {
        next: null,
        forkedTo: null,
        creationTime: 0,
        id: u72AddLe(id, numberToU72(2)).toBase64(),
        instanceSave: {
          encoded_save: "",
          nickname: "<not given>",
          net_worth: "0",
        }
      };

      if (Math.random() >= forkTemp) {
        cs = cs.forkedTo;
        continue;
      };

      i++;
    }

    cs.next = {
      next: null,
      forkedTo: null,
      creationTime: 0,
      id: u72AddLe(id, numberToU72(1)).toBase64(),
      instanceSave: {
        encoded_save: "",
        nickname: "<not given>",
        net_worth: "0",
      }
    };

    cs = cs.next;
  }

  drawStepTree(root);
}
