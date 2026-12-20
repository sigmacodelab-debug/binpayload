import { performance } from "node:perf_hooks";
import { encodeSigmaCode, decodeSigmaCode } from "../src/index.js";

const encoder = new TextEncoder();
const CONFIG = {
  warmup: 1,
  iterations: 3,
  objectItems: 10000,
  arrayItems: 100000
};

function createLargeObject() {
  const data = {};
  for (let i = 0; i < CONFIG.objectItems; i++) {
    data[`user_${i}`] = {
      id: i,
      name: `User ${i}`,
      active: i % 2 === 0,
      score: i * 1.5
    };
  }
  return data;
}

function createLargeArray() {
  return Array.from({ length: CONFIG.arrayItems }, (_, i) => i * 1.5);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTime(ms) {
  return `${ms.toFixed(2)} ms`;
}

function getMemory() {
  const memory = process.memoryUsage();
  return {
    heapUsed: memory.heapUsed,
    rss: memory.rss,
    external: memory.external,
    arrayBuffers: memory.arrayBuffers
  };
}

function cleanMemory() {
  if (global.gc) {
    global.gc();
  }
}

function benchmark(name, callback) {
  for (let i = 0; i < CONFIG.warmup; i++) {
    callback();
  }
  cleanMemory();
  const start = performance.now();
  for (let i = 0; i < CONFIG.iterations; i++) {
    callback();
  }

  const total = performance.now() - start;
  const average = total / CONFIG.iterations;
  
  console.log(`\n${name}`);
  console.log(`  Total:   ${formatTime(total)}`);
  console.log(`  Average: ${formatTime(average)}`);
  console.log(`  Ops/sec: ${(1000 / average).toFixed(2)}`);

  return average;
}

function compareSize(name, data, binaryPayload) {
  const json = JSON.stringify(data);
  const jsonBytes = encoder.encode(json).length;
  const binaryBytes = binaryPayload.length;
  const difference = binaryBytes - jsonBytes;
  const percentage = (difference / jsonBytes) * 100;

  console.log(`\n${name} Size Comparison`);
  console.log(`  JSON:   ${formatBytes(jsonBytes)}`);
  console.log(`  Binary: ${formatBytes(binaryBytes)}`);

  if (difference < 0) {
    console.log(`  Binary is ${Math.abs(percentage).toFixed(2)}% smaller`);
  } else if (difference > 0) {
    console.log(`  Binary is ${percentage.toFixed(2)}% larger`);
  } else {
    console.log("  Both sizes are equal");
  }
}

function memoryBenchmark(name, data) {
  cleanMemory();
  const before = getMemory();
  const payload = encodeSigmaCode(data);
  const restored = decodeSigmaCode(payload);
  const after = getMemory();

  console.log(`\n${name} Memory Usage`);

  for (const key of Object.keys(before)) {
    const difference = after[key] - before[key];
    console.log(
      `  ${key}: ${formatBytes(before[key])} -> ${formatBytes(after[key])} (delta: ${formatBytes(difference)})`
    );
  }

  console.log(`  Payload retained: ${formatBytes(payload.byteLength)}`);
  return { payload, restored };
}

function runBenchmark(name, data) {
  console.log("\n================================");
  console.log(name);
  console.log("================================");

  let payload;
  benchmark("Encoding", () => {
    payload = encodeSigmaCode(data);
  });
  benchmark("Decoding", () => {
    decodeSigmaCode(payload);
  });
  compareSize(name, data, payload);
  return payload;
}

console.log("BinPayload Performance Benchmark");
console.log("================================");
console.log("\nConfiguration:");
console.log(`  Warmup: ${CONFIG.warmup}`);
console.log(`  Iterations: ${CONFIG.iterations}`);
console.log(`  Object items: ${CONFIG.objectItems}`);
console.log(`  Array items: ${CONFIG.arrayItems}`);
console.log(`  Node.js: ${process.version}`);

const largeObject = createLargeObject();
const largeArray = createLargeArray();
const objectPayload = runBenchmark("Large Object", largeObject);
const arrayPayload = runBenchmark("Large Array", largeArray);

memoryBenchmark("Large Object", largeObject);
memoryBenchmark("Large Array", largeArray);

console.log("\n================================");
console.log("Benchmark Summary");
console.log("================================");

console.log(`Object payload: ${formatBytes(objectPayload.length)}`);
console.log(`Array payload: ${formatBytes(arrayPayload.length)}`);
console.log("\nBenchmark completed.");
