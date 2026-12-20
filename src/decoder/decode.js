import { ByteReader } from "../utils/bytes.js";
import { TYPES, MAGIC, VERSION } from "../core/types.js";
import { LIMITS } from "../core/limits.js";

const decoder = new TextDecoder("utf-8", { fatal: true });

function decodeBody(type, bytes, depth = 0) {
  if (depth > LIMITS.MAX_DEPTH) {
    throw new RangeError("Maximum nesting depth exceeded");
  }
  if (!Object.values(TYPES).includes(type)) {
    throw new Error(`Invalid binary data type: ${type}`);
  }
  const reader = new ByteReader(bytes);
  let value;

  switch (type) {
    case TYPES.NULL:
      if (bytes.length !== 0) throw new Error("Invalid null length");
      value = null;
      break;
    case TYPES.UNDEFINED:
      if (bytes.length !== 0) throw new Error("Invalid undefined length");
      value = undefined;
      break;
    case TYPES.BOOLEAN: {
      if (bytes.length !== 1) throw new Error("Invalid boolean length");
      const flag = reader.readByte();
      if (flag > 1) throw new Error("Invalid boolean value");
      value = flag === 1;
      break;
    }
    case TYPES.NUMBER:
      if (bytes.length !== 8) throw new Error("Invalid number length");
      value = reader.readFloat64();
      break;
    case TYPES.STRING:
      value = decoder.decode(bytes);
      reader.offset = bytes.length;
      break;
    case TYPES.BIGINT: {
      if (bytes.length < 1) throw new Error("Invalid BigInt length");
      const sign = reader.readByte();
      if (sign > 1) throw new Error("Invalid BigInt sign");
      const magnitude = reader.readBytes(bytes.length - 1);
      if (magnitude.length > 0 && magnitude[0] === 0)
        throw new Error("Invalid BigInt magnitude");
      let hex = "";
      for (const byte of magnitude) hex += byte.toString(16).padStart(2, "0");
      const number = hex.length ? BigInt("0x" + hex) : 0n;
      if (sign === 1 && number === 0n)
        throw new Error("Invalid negative zero BigInt");
      value = sign ? -number : number;
      break;
    }
    case TYPES.BINARY:
      value = bytes.slice().buffer;
      reader.offset = bytes.length;
      break;
    case TYPES.DATE:
      value = new Date(reader.readFloat64());
      break;

    case TYPES.MAP: {
      const count = reader.readUint32();
      if (count > LIMITS.MAX_CONTAINER_ITEMS) {
        throw new RangeError("Map item limit exceeded");
      }
      value = new Map();
      for (let i = 0; i < count; i++) {
        const key = readValue(reader, depth + 1);
        const item = readValue(reader, depth + 1);
        value.set(key, item);
      }
      break;
    }
    case TYPES.SET: {
      const count = reader.readUint32();
      if (count > LIMITS.MAX_CONTAINER_ITEMS) {
        throw new RangeError("Set item limit exceeded");
      }
      value = new Set();
      for (let i = 0; i < count; i++) {
        value.add(readValue(reader, depth + 1));
      }
      break;
    }
    case TYPES.TYPED_ARRAY: {
      const names = [
        "Int8Array",
        "Uint8Array",
        "Uint8ClampedArray",
        "Int16Array",
        "Uint16Array",
        "Int32Array",
        "Uint32Array",
        "Float32Array",
        "Float64Array",
        "BigInt64Array",
        "BigUint64Array"
      ];

      const index = reader.readByte();
      const count = reader.readUint32();
      if (count > LIMITS.MAX_CONTAINER_ITEMS) {
        throw new RangeError("Typed array item limit exceeded");
      }
      const Constructor = globalThis[names[index]];
      if (!Constructor) {
        throw new Error("Unsupported typed array");
      }
      const items = [];
      for (let i = 0; i < count; i++) {
        items.push(readValue(reader, depth + 1));
      }
      value = new Constructor(items);
      break;
    }
    case TYPES.ARRAY: {
      const count = reader.readUint32();
      if (count > LIMITS.MAX_CONTAINER_ITEMS) {
        throw new RangeError("Array item limit exceeded");
      }
      if (count > reader.buffer.length) throw new Error("Invalid array count");
      value = [];
      for (let i = 0; i < count; i++) value.push(readValue(reader, depth + 1));
      break;
    }
    case TYPES.OBJECT: {
      const count = reader.readUint32();
      if (count > LIMITS.MAX_CONTAINER_ITEMS) {
        throw new RangeError("Object item limit exceeded");
      }
      if (count > reader.buffer.length) throw new Error("Invalid object count");
      value = {};
      for (let i = 0; i < count; i++) {
        const key = readValue(reader, depth + 1);
        if (Object.hasOwn(value, key)) {
          throw new Error("Duplicate object key");
        }
        if (typeof key !== "string") throw new Error("Invalid object key");
        if (Object.prototype.hasOwnProperty.call(value, key))
          throw new Error("Duplicate object key");
        const item = readValue(reader, depth + 1);
        Object.defineProperty(value, key, {
          value: item,
          enumerable: true,
          writable: true,
          configurable: true
        });
      }
      break;
    }
    default:
      throw new Error(`Unknown binary data type: ${type}`);
  }

  if (reader.offset !== bytes.length) throw new Error("Invalid data length");
  return value;
}

function readValue(reader, depth = 0) {
  if (depth > LIMITS.MAX_DEPTH) {
    throw new RangeError("Maximum nesting depth exceeded");
  }

  const type = reader.readByte();
  if (!Object.values(TYPES).includes(type)) {
    throw new Error(`Invalid binary data type: ${type}`);
  }
  const length = reader.readUint32();
  const body = reader.readBytes(length);

  return decodeBody(type, body, depth);
}

export function decodeSigmaCode(payload) {
  if (payload.length > LIMITS.MAX_PAYLOAD_SIZE) {
    throw new RangeError("Maximum payload size exceeded");
  }
  if (!(payload instanceof Uint8Array))
    throw new TypeError("Payload must be a Uint8Array");
  if (payload.length < 10) throw new Error("Invalid or incomplete BinPayload");

  const reader = new ByteReader(payload);
  const magic = reader.readBytes(MAGIC.length);

  for (let i = 0; i < MAGIC.length; i++) {
    if (magic[i] !== MAGIC[i]) throw new Error("Invalid BinPayload header");
  }

  const version = reader.readByte();
  if (version !== VERSION)
    throw new Error(`Unsupported BinPayload version: ${version}`);

  const type = reader.readByte();
  const length = reader.readUint32();
  const body = reader.readBytes(length);

  if (reader.offset !== payload.length)
    throw new Error("Unexpected trailing payload data");
  return decodeBody(type, body);
}


