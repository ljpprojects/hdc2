// Not an actual source file, just dumping snippets

// Node counter test and benchmark ig but I'm not timing anything it is all just
// by general vibes

const testRoot: TimeStep = {
  next: null,
  forkedTo: null,
  creationTime: 0,
  id: new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0]),
  instanceSave: {
    encoded_save: "",
    nickname: "<not given>",
    net_worth: "0"
  },
};

const count = 5_000_000;
const forkTemp = 0.3;
for (let i = 1, cs = testRoot; i < count; i++) {
  const id = new DataView(cs.id.buffer, cs.id.byteOffset, cs.id.byteLength)
    .getBigUint64(0, true);

  if (Math.random() <= forkTemp && i + 1 < count) {
    cs.forkedTo = {
      next: null,
      forkedTo: null,
      creationTime: 0,
      id: new Uint8Array(new BigUint64Array([id + BigInt(2)]).buffer),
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
    id: new Uint8Array(new BigUint64Array([id + BigInt(1)]).buffer),
    instanceSave: {
      encoded_save: "",
      nickname: "<not given>",
      net_worth: "0",
    }
  };

  cs = cs.next;
}

try {
  console.warn("Recursive", countStepsNonLinearR(testRoot)); // Recursive
} catch (_) { }

try {
  countStepsNonLinearCPS(testRoot, 0, n => { // Continuation-passing style
    console.warn("CPS", n);
    return n;
  });
} catch (_) {}

// Iterative, just the CPS as a state machine
console.warn("Iterative", countStepsNonLinear(testRoot))

// Rankings:
//
// 1. I'm calling it quits CPS and iterative are both managing 5 MILLION nodes. HOW!?!?!? CPS IS SLOW BUT HOW IS IT NOT FAILING!?!?!?!?!? DOES WEBKIT DO TCO IN THE BROWSER!?!?!?
// 2. Recursive (fails at ~190000 nodes)
