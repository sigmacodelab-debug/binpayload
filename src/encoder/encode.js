import { ByteWriter } from "../utils/bytes.js";
import { TYPES, MAGIC, VERSION } from "../core/types.js";
import { LIMITS } from "../core/limits.js";

const encoder = new TextEncoder();

function concatBytes(...parts) {
  const length = parts.reduce((total, part) => total + part.length, 0);

  const result = new Uint8Array(length);
  let offset = 0;

  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function detectType(value) {
  if (value === null) return TYPES.NULL;
  if (value === undefined) return TYPES.UNDEFINED;

  if (typeof value === "boolean") return TYPES.BOOLEAN;
  if (typeof value === "number") return TYPES.NUMBER;
  if (typeof value === "string") return TYPES.STRING;
  if (typeof value === "bigint") return TYPES.BIGINT;

  if (Array.isArray(value)) return TYPES.ARRAY;
  if (value instanceof Date) return TYPES.DATE;
  if (value instanceof Map) return TYPES.MAP;
  if (value instanceof Set) return TYPES.SET;

  if (ArrayBuffer.isView(value)) {
    if (value instanceof DataView) {
      throw new TypeError("DataView is not supported");
    }
    return TYPES.TYPED_ARRAY;
  }

  if (value instanceof ArrayBuffer) {
    return TYPES.BINARY;
  }

  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype === Object.prototype || prototype === null) {
      return TYPES.OBJECT;
    }
  }

  throw new TypeError(`Unsupported data type: ${typeof value}`);
}

function encodeBigInt(value) {
  const writer = new ByteWriter(LIMITS.MAX_PAYLOAD_SIZE - 10);

  writer.writeByte(value < 0n ? 1 : 0);
  let hex = (value < 0n ? -value : value).toString(16);

  if (hex.length % 2 !== 0) hex = "0" + hex;

  const bytes =
    value === 0n
      ? new Uint8Array(0)
      : Uint8Array.from(hex.match(/.{2}/g).map(byte => parseInt(byte, 16)));

  writer.writeBytes(bytes);
  return writer.toUint8Array();
}

function encodeBody(value, type, stack, depth = 0) {
  const writer = new ByteWriter(LIMITS.MAX_PAYLOAD_SIZE - 10);

  switch (type) {
    case TYPES.NULL:
    case TYPES.UNDEFINED:
      return new Uint8Array(0);
    case TYPES.BOOLEAN:
      writer.writeByte(value ? 1 : 0);
      break;
    case TYPES.NUMBER:
      writer.writeFloat64(value);
      break;
    case TYPES.STRING:
      writer.writeBytes(encoder.encode(value));
      break;
    case TYPES.BIGINT:
      return encodeBigInt(value);
    case TYPES.BINARY: {
      let bytes;
      if (value instanceof ArrayBuffer) {
        bytes = new Uint8Array(value);
      } else if (ArrayBuffer.isView(value)) {
        bytes = new Uint8Array(
          value.buffer,
          value.byteOffset,
          value.byteLength
        );
      } else {
        bytes = value;
      }

      writer.writeBytes(bytes);
      break;
    }
    case TYPES.DATE:
      writer.writeFloat64(value.getTime());
      break;
    case TYPES.MAP: {
      if (value.size > LIMITS.MAX_CONTAINER_ITEMS) {
        throw new RangeError("Map item limit exceeded");
      }
      writer.writeUint32(value.size);
      for (const [key, item] of value) {
        writer.writeBytes(encodeValue(key, stack, depth + 1));
        writer.writeBytes(encodeValue(item, stack, depth + 1));
      }
      break;
    }
    case TYPES.SET: {
      if (value.size > LIMITS.MAX_CONTAINER_ITEMS) {
        throw new RangeError("Set item limit exceeded");
      }
      writer.writeUint32(value.size);
      for (const item of value) {
        writer.writeBytes(encodeValue(item, stack, depth + 1));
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

      const index = names.indexOf(value.constructor.name);
      if (index === -1) {
        throw new TypeError("Unsupported typed array");
      }
      if (value.length > LIMITS.MAX_CONTAINER_ITEMS) {
        throw new RangeError("Typed array item limit exceeded");
      }

      writer.writeByte(index);
      writer.writeUint32(value.length);
      for (const item of value) {
        writer.writeBytes(encodeValue(item, stack, depth + 1));
      }
      break;
    }
    case TYPES.ARRAY: {
      if (value.length > LIMITS.MAX_CONTAINER_ITEMS)
        throw new RangeError("Array item limit exceeded");
      writer.writeUint32(value.length);
      for (let i = 0; i < value.length; i++) {
        if (!(i in value)) {
          throw new TypeError("Sparse arrays are not supported");
        }
        writer.writeBytes(encodeValue(value[i], stack, depth + 1));
      }
      break;
    }
    case TYPES.OBJECT: {
      const keys = Object.keys(value);
      if (keys.length > LIMITS.MAX_CONTAINER_ITEMS) {
        throw new RangeError("Object item limit exceeded");
      }
      writer.writeUint32(keys.length);

      for (const key of keys) {
        writer.writeBytes(encodeValue(key, stack, depth + 1));
        writer.writeBytes(encodeValue(value[key], stack, depth + 1));
      }
      break;
    }
    default:
      throw new TypeError("Unknown data type");
  }
  return writer.toUint8Array();
}

function encodeValue(value, stack, depth = 0) {
  if (depth > LIMITS.MAX_DEPTH) {
    throw new RangeError("Maximum nesting depth exceeded");
  }
  const type = detectType(value);

  if (
    type === TYPES.ARRAY ||
    type === TYPES.OBJECT ||
    type === TYPES.MAP ||
    type === TYPES.SET
  ) {
    if (stack.has(value)) {
      throw new TypeError("Circular references are not supported");
    }
    stack.add(value);
  }

  let body;
  try {
    body = encodeBody(value, type, stack, depth);
  } finally {
    if (
      type === TYPES.ARRAY ||
      type === TYPES.OBJECT ||
      type === TYPES.MAP ||
      type === TYPES.SET
    ) {
      stack.delete(value);
    }
  }

  if (body.length > 0xffffffff)
    throw new RangeError("Payload value is too large");
  const writer = new ByteWriter(LIMITS.MAX_PAYLOAD_SIZE - 10);
  writer.writeByte(type);
  writer.writeUint32(body.length);
  writer.writeBytes(body);

  return writer.toUint8Array();
}

export function encodeSigmaCode(value) {
  let type = detectType(value);
  let body = encodeBody(value, type, new WeakSet());

  if (body.length + 10 > LIMITS.MAX_PAYLOAD_SIZE) {
    throw new RangeError("Maximum payload size exceeded");
  }

  if (body.length > 0xffffffff) {
    throw new RangeError("Payload is too large");
  }

  const writer = new ByteWriter(LIMITS.MAX_PAYLOAD_SIZE - 10);
  writer.writeBytes(MAGIC);
  writer.writeByte(VERSION);
  writer.writeByte(type);
  writer.writeUint32(body.length);
  writer.writeBytes(body);

  return writer.toUint8Array();
}
