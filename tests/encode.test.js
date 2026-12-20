import test from "node:test";
import assert from "node:assert/strict";
import { encodeSigmaCode } from "../src/index.js";
import { ByteWriter } from "../src/utils/bytes.js";

test("Encode string", () => {
  const result = encodeSigmaCode("Hello World");
  assert.ok(result instanceof Uint8Array);
});

test("Encode object", () => {
  const result = encodeSigmaCode({
    name: "Noor",
    age: 26
  });

  assert.ok(result instanceof Uint8Array);
});

test("Encode array", () => {
  const result = encodeSigmaCode([10, 20, 30]);
  assert.ok(result instanceof Uint8Array);
});

test("Encode BigInt", () => {
  const result = encodeSigmaCode(123456789n);
  assert.ok(result instanceof Uint8Array);
});

test("Encode null", () => {
  const result = encodeSigmaCode(null);
  assert.ok(result instanceof Uint8Array);
});

test("Reject circular references", () => {
  const data = {};
  data.self = data;

  assert.throws(() => encodeSigmaCode(data), /Circular references/);
});

test("Reject excessive array items", () => {
  const data = new Array(1000001);

  assert.throws(() => encodeSigmaCode(data), /Array item limit exceeded/);
});

test("Reject excessive nesting", () => {
  let data = "deep";

  for (let i = 0; i < 130; i++) {
    data = [data];
  }

  assert.throws(() => encodeSigmaCode(data), /Maximum nesting depth exceeded/);
});



test("Prevent buffer allocation beyond limit", () => {
  const writer = new ByteWriter(100);

  writer.writeBytes(new Uint8Array(65));

  assert.equal(writer.buffer.length, 100);

  assert.throws(
    () => writer.writeBytes(new Uint8Array(36)),
    /Maximum binary buffer size exceeded/
  );

  assert.equal(writer.buffer.length, 100);
});