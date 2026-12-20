# BinPayload Binary Format

## Overview

BinPayload uses a structured, versioned binary format.

Every top-level payload contains a fixed header followed by the encoded value body.

## Header Structure

| Field | Size | Description |
|---|---:|---|
| Magic | 4 bytes | BPLD identifier |
| Version | 1 byte | Binary format version |
| Type | 1 byte | Root value type |
| Body Length | 4 bytes | Body length |
| Body | Variable | Encoded value |

Total header size: 10 bytes.

## Magic Identifier

The magic identifier is:

`42 50 4C 44`

ASCII representation:

`BPLD`

It identifies a BinPayload binary payload.

## Version

Current format version:

`0x01`

The decoder validates the format version before decoding the payload.

## Type Identifiers

| Type | Identifier |
|---|---:|
| NULL | 0x00 |
| BOOLEAN | 0x01 |
| NUMBER | 0x02 |
| STRING | 0x03 |
| ARRAY | 0x04 |
| OBJECT | 0x05 |
| BIGINT | 0x06 |
| UNDEFINED | 0x07 |
| BINARY | 0x08 |
| DATE | 0x09 |
| MAP | 0x0A |
| SET | 0x0B |
| TYPED_ARRAY | 0x0C |

## Nested Values

Nested values use:

- 1 byte type identifier.
- 4 bytes body length.
- Variable-length body.

Arrays, objects, maps and sets use this nested value representation for their entries.

## Number

Numbers are stored using an IEEE 754 Float64 representation.

This preserves supported JavaScript number values, including:

- NaN
- Infinity
- -Infinity
- -0

## String

Strings are encoded using UTF-8.

The decoder rejects invalid UTF-8 sequences.

## BigInt

BigInt values store their sign and magnitude.

## Binary

ArrayBuffer values store their binary bytes.

## Date

Date values store their timestamp.

Invalid Date values are also supported.

## TypedArray

Typed arrays store:

- Typed array constructor identifier.
- Element count.
- Encoded element values.

DataView is not supported.

## Security and Limits

Current limits:

| Limit | Value |
|---|---:|
| Maximum payload size | 64 MB |
| Maximum nesting depth | 128 |
| Maximum container items | 1,000,000 |

The decoder checks:

- Magic identifier.
- Format version.
- Type identifiers.
- Payload length.
- Truncated payloads.
- Trailing bytes.
- Invalid UTF-8.
- Duplicate object keys.
- Maximum nesting depth.
- Maximum container item count.

Circular references are rejected during encoding.

## Compatibility

Format version 1 is the current BinPayload format.

Future incompatible format changes must use a new version identifier.