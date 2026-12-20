export const TYPES = Object.freeze({
  NULL: 0x00,
  BOOLEAN: 0x01,
  NUMBER: 0x02,
  STRING: 0x03,
  ARRAY: 0x04,
  OBJECT: 0x05,
  BIGINT: 0x06,
  UNDEFINED: 0x07,
  BINARY: 0x08,
  DATE: 0x09,
  MAP: 0x0a,
  SET: 0x0b,
  TYPED_ARRAY: 0x0c
});

export const MAGIC = new Uint8Array([0x42, 0x50, 0x4c, 0x44]);

export const VERSION = 0x01;
export const HEADER_SIZE = 10;
