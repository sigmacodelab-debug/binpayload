import {
  encodeSigmaCode,
  decodeSigmaCode
} from "binpayload";

const original = {
  name: "BinPayload",
  platform: "Node.js",
  version: 1,
  values: [10, 20, 30],
  createdAt: new Date()
};

const payload = encodeSigmaCode(original);
const restored = decodeSigmaCode(payload);

console.log("Original:", original);
console.log("Restored:", restored);
console.log("Payload Size:", payload.byteLength);
console.log("Success:", restored.name === original.name);