# BinPayload

Universal binary data serialization library for JavaScript.

BinPayload converts supported JavaScript values into a structured binary payload and restores them back into JavaScript values.

## Features

- Binary encoding and decoding.
- Browser and Node.js support.
- Nested arrays and objects.
- String, number, boolean, null and undefined.
- BigInt support.
- Date support, including invalid Date values.
- Map and Set support.
- ArrayBuffer support.
- TypedArray support, including BigInt typed arrays.
- Special number support: NaN, Infinity, -Infinity and -0.
- Circular reference protection.
- Maximum payload size and nesting limits.
- Versioned binary format.

## Installation

bash
npm install binpayload

## Quick Start

javascript
import {
encodeSigmaCode,
decodeSigmaCode
} from "binpayload";

const data = {
name: "Noor",
age: 26,
active: true,
balance: 1500.50,
tags: ["javascript", "binary"],
createdAt: new Date()
};

// Encode
const payload = encodeSigmaCode(data);

// Decode
const restored = decodeSigmaCode(payload);

console.log(restored);

## Public API

### encodeSigmaCode(value)

Encodes a supported JavaScript value into a binary payload.

javascript
const payload = encodeSigmaCode({
message: "Hello BinPayload"
});

console.log(payload instanceof Uint8Array);

**Returns:** `Uint8Array`

### decodeSigmaCode(payload)

Decodes a BinPayload binary payload into its original JavaScript value.

javascript
const restored = decodeSigmaCode(payload);

console.log(restored);

**Parameter:** `Uint8Array`

**Returns:** Decoded JavaScript value.

Invalid, corrupted, unsupported or incompatible payloads throw an error.

## Supported Data Types

| Data type   | Supported |
| ----------- | --------- |
| Null        | Yes       |
| Undefined   | Yes       |
| Boolean     | Yes       |
| Number      | Yes       |
| String      | Yes       |
| BigInt      | Yes       |
| Array       | Yes       |
| Object      | Yes       |
| Date        | Yes       |
| Map         | Yes       |
| Set         | Yes       |
| ArrayBuffer | Yes       |
| TypedArray  | Yes       |

Supported typed arrays:

- Int8Array
- Uint8Array
- Uint8ClampedArray
- Int16Array
- Uint16Array
- Int32Array
- Uint32Array
- Float32Array
- Float64Array
- BigInt64Array
- BigUint64Array

DataView and unsupported object types are not supported.

## Nested Data Example

javascript
const data = {
user: {
name: "Noor",
details: {
age: 26,
verified: true
}
},
products: [
{ id: 1, name: "Rice" },
{ id: 2, name: "Wheat" }
]
};

const payload = encodeSigmaCode(data);
const result = decodeSigmaCode(payload);

## Map and Set Example

javascript
const data = {
users: new Map([
["user1", "Noor"],
["user2", "Munir"]
]),
categories: new Set([
"Agriculture",
"Business",
"Education"
])
};

const payload = encodeSigmaCode(data);
const restored = decodeSigmaCode(payload);

## Binary Data Example

javascript
const data = new Uint8Array([
10, 20, 30, 40, 50
]);

const payload = encodeSigmaCode(data);
const restored = decodeSigmaCode(payload);

console.log(restored);

## Browser Usage

BinPayload supports modern browsers using JavaScript ES modules.

javascript
import {
encodeSigmaCode,
decodeSigmaCode
} from "./src/index.js";

const data = {
message: "Hello Browser"
};

const payload = encodeSigmaCode(data);
const result = decodeSigmaCode(payload);

console.log(result);

See `examples/browser.html`.

## Node.js Usage

javascript
import {
encodeSigmaCode,
decodeSigmaCode
} from "binpayload";

const payload = encodeSigmaCode({
platform: "Node.js"
});

const result = decodeSigmaCode(payload);

console.log(result);

See `examples/node.js`.

## Limitations

- Circular references are rejected.
- Unsupported object types are rejected.
- DataView is not supported.
- Maximum payload size: 64 MB.
- Maximum nesting depth: 128.
- Maximum container items: 1,000,000.
- The decoder expects a valid BinPayload binary payload.
- The current package provides an ES module API; CommonJS `require()` is not supported.

## Browser Compatibility

Designed for modern browsers with support for:

- ES modules
- BigInt
- TextEncoder
- TextDecoder
- TypedArrays
- Object.hasOwn
- Map and Set

Older browsers without these features are not supported by the current release.

## Node.js Compatibility

Minimum supported version: Node.js 18.

Tested development environment: Node.js v24.23.0.

## Binary Format

BinPayload uses a versioned binary format.

Read:

`docs/BINARY-FORMAT.md`

## Performance

Run the benchmark suite:

bash
npm run benchmark

The benchmark measures:

- Large object encoding and decoding.
- Large array encoding and decoding.
- Memory usage.
- JSON and binary payload sizes.

Performance and payload size depend on the data structure and execution environment. Consult actual benchmark output before making performance comparisons.

## Development

Install development dependencies:

bash
npm install

Run tests:

bash
npm test

Check TypeScript declarations:

bash
npm run typecheck

Run benchmarks:

bash
npm run benchmark

## License

MIT
