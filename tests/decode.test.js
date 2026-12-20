import test from "node:test";
import assert from "node:assert/strict";
import { encodeSigmaCode, decodeSigmaCode } from "../src/index.js";

test("String round trip", () => {
  const original = "Hello World";

  assert.equal(decodeSigmaCode(encodeSigmaCode(original)), original);
});

test("Object round trip", () => {
  const original = {
    name: "Noor",
    age: 26,
    active: true
  };

  assert.deepEqual(decodeSigmaCode(encodeSigmaCode(original)), original);
});

test("Nested array round trip", () => {
  const original = [
    10,
    "Hello",
    {
      active: true,
      values: [1, 2, 3]
    }
  ];

  assert.deepEqual(decodeSigmaCode(encodeSigmaCode(original)), original);
});

test("BigInt round trip", () => {
  const original = 12345678901234567890n;

  assert.equal(decodeSigmaCode(encodeSigmaCode(original)), original);
});

test("Undefined round trip", () => {
  assert.equal(decodeSigmaCode(encodeSigmaCode(undefined)), undefined);
});

test("Binary round trip", () => {
  const original = new Uint8Array([10, 20, 30]);

  assert.deepEqual(decodeSigmaCode(encodeSigmaCode(original)), original);
});

test("Reject invalid payload", () => {
  assert.throws(() => decodeSigmaCode(new Uint8Array([1, 2, 3])));
});


test("Reject excessive payload size", () => {
  const payload = new Uint8Array(
    64 * 1024 * 1024 + 1
  );

  assert.throws(
    () => decodeSigmaCode(payload),
    /Maximum payload size exceeded/
  );
});



function makePayload(type, body) {
  const payload = new Uint8Array(10 + body.length);
  const view = new DataView(payload.buffer);

  payload.set([0x42, 0x50, 0x4c, 0x44]);
  payload[4] = 1;
  payload[5] = type;
  view.setUint32(6, body.length, false);
  payload.set(body, 10);

  return payload;
}

function makeValue(type, body) {
  const result = new Uint8Array(5 + body.length);
  result[0] = type;
  new DataView(result.buffer).setUint32(1, body.length, false);
  result.set(body, 5);
  return result;
}

function joinBytes(...parts) {
  const result = new Uint8Array(
    parts.reduce((sum, part) => sum + part.length, 0)
  );

  let offset = 0;

  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }

  return result;
}

test("Reject invalid type identifier", () => {
  assert.throws(
    () => decodeSigmaCode(makePayload(255, new Uint8Array())),
    /Invalid binary data type/
  );
});

test("Reject invalid UTF-8", () => {
  assert.throws(
    () => decodeSigmaCode(
      makePayload(3, new Uint8Array([0xff]))
    )
  );
});

test("Reject duplicate object keys", () => {
  const count = new Uint8Array(4);
  new DataView(count.buffer).setUint32(0, 2, false);

  const key = makeValue(3, new TextEncoder().encode("name"));

  const numberBody = new Uint8Array(8);
  new DataView(numberBody.buffer).setFloat64(0, 10, false);

  const first = makeValue(2, numberBody);
  const second = makeValue(2, numberBody);

  const body = joinBytes(
    count,
    key,
    first,
    key,
    second
  );

  assert.throws(
    () => decodeSigmaCode(makePayload(5, body)),
    /Duplicate object key/
  );
});

test("Reject truncated payload", () => {
  const payload = makePayload(
    3,
    new Uint8Array([65, 66, 67])
  );

  assert.throws(
    () => decodeSigmaCode(payload.slice(0, -1))
  );
});

test("Reject trailing payload bytes", () => {
  const payload = makePayload(3, new Uint8Array([65]));
  const malformed = joinBytes(
    payload,
    new Uint8Array([99])
  );

  assert.throws(
    () => decodeSigmaCode(malformed),
    /trailing payload/
  );
});

test("Reject invalid nested type", () => {
  const count = new Uint8Array(4);
  new DataView(count.buffer).setUint32(0, 1, false);

  const invalidChild = new Uint8Array([
    255, 0, 0, 0, 0
  ]);

  assert.throws(
    () => decodeSigmaCode(
      makePayload(4, joinBytes(count, invalidChild))
    ),
    /Invalid binary data type/
  );
});

test("Date round trip", () => {
  const original = new Date("2026-12-20T10:30:00Z");

  const restored = decodeSigmaCode(
    encodeSigmaCode(original)
  );

  assert.ok(restored instanceof Date);
  assert.equal(restored.getTime(), original.getTime());
});

test("Invalid Date round trip", () => {
  const original = new Date(NaN);

  const restored = decodeSigmaCode(
    encodeSigmaCode(original)
  );

  assert.ok(restored instanceof Date);
  assert.ok(Number.isNaN(restored.getTime()));
});

test("Map round trip", () => {
  const original = new Map([
    ["name", "Noor"],
    ["age", 26],
    [1, { active: true }]
  ]);

  assert.deepEqual(
    decodeSigmaCode(encodeSigmaCode(original)),
    original
  );
});

test("Set round trip", () => {
  const original = new Set([
    "PHP",
    "JavaScript",
    100
  ]);

  assert.deepEqual(
    decodeSigmaCode(encodeSigmaCode(original)),
    original
  );
});

test("ArrayBuffer round trip", () => {
  const original = new Uint8Array([
    10, 20, 30, 40
  ]).buffer;

  const restored = decodeSigmaCode(
    encodeSigmaCode(original)
  );

  assert.ok(restored instanceof ArrayBuffer);

  assert.deepEqual(
    new Uint8Array(restored),
    new Uint8Array(original)
  );
});

test("Typed arrays round trip", () => {
  const original = new Int16Array([10, -20, 300]);

  const restored = decodeSigmaCode(
    encodeSigmaCode(original)
  );

  assert.ok(restored instanceof Int16Array);
  assert.deepEqual(restored, original);
});

test("BigInt typed array round trip", () => {
  const original = new BigInt64Array([
    100n,
    -200n,
    300n
  ]);

  const restored = decodeSigmaCode(
    encodeSigmaCode(original)
  );

  assert.ok(restored instanceof BigInt64Array);
  assert.deepEqual(restored, original);
});

test("Special numbers round trip", () => {
  for (const original of [
    NaN,
    Infinity,
    -Infinity,
    -0
  ]) {
    const restored = decodeSigmaCode(
      encodeSigmaCode(original)
    );

    assert.ok(Object.is(restored, original));
  }
});

test("Map circular reference rejection", () => {
  const original = new Map();
  original.set("self", original);

  assert.throws(
    () => encodeSigmaCode(original),
    /Circular references/
  );
});

test("Set circular reference rejection", () => {
  const original = new Set();
  original.add(original);

  assert.throws(
    () => encodeSigmaCode(original),
    /Circular references/
  );
});