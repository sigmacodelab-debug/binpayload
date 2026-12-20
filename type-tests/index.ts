import {
  encodeSigmaCode,
  decodeSigmaCode,
  type SigmaValue
} from "binpayload";

const data: SigmaValue = {
  name: "BinPayload",
  active: true,
  amount: 100.50,
  createdAt: new Date(),
  bigNumber: 123456789n,
  buffer: new ArrayBuffer(8),
  typed: new Uint16Array([10, 20, 30]),
  map: new Map([
    ["one", 1]
  ]),
  set: new Set(["one", "two"]),
  nested: {
    values: [10, 20, 30]
  }
};

const payload: Uint8Array = encodeSigmaCode(data);
const restored: SigmaValue = decodeSigmaCode(payload);

void restored;