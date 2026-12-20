export class ByteWriter {
  constructor(maxSize = Infinity) {
    this.maxSize = maxSize;
    this.buffer = new Uint8Array(64);
    this.offset = 0;
  }

  ensure(size) {
    const required = this.offset + size;
    if (required > this.maxSize) {
      throw new RangeError("Maximum binary buffer size exceeded");
    }
    if (required <= this.buffer.length) return;
    let capacity = this.buffer.length;
    while (capacity < required) {
      capacity = Math.min(
        capacity * 2,
        this.maxSize
      );
    }

    const next = new Uint8Array(capacity);
    next.set(this.buffer);
    this.buffer = next;
  }

  writeByte(value) {
    this.ensure(1);
    this.buffer[this.offset++] = value & 0xff;
  }

  writeBytes(bytes) {
    this.ensure(bytes.length);
    this.buffer.set(bytes, this.offset);
    this.offset += bytes.length;
  }

  writeUint32(value) {
    this.ensure(4);
    new DataView(this.buffer.buffer).setUint32(this.offset, value, false);
    this.offset += 4;
  }

  writeFloat64(value) {
    this.ensure(8);
    new DataView(this.buffer.buffer).setFloat64(this.offset, value, false);
    this.offset += 8;
  }

  toUint8Array() {
    return this.buffer.slice(0, this.offset);
  }
}

export class ByteReader {
  constructor(bytes) {
    this.buffer = bytes;
    this.offset = 0;
  }

  ensure(size) {
    if (this.offset + size > this.buffer.length)
      throw new Error("Unexpected end of binary payload");
  }

  readByte() {
    this.ensure(1);
    return this.buffer[this.offset++];
  }

  readBytes(size) {
    this.ensure(size);
    const bytes = this.buffer.subarray(this.offset, this.offset + size);
    this.offset += size;
    return bytes;
  }

  readUint32() {
    this.ensure(4);
    const value = new DataView(
      this.buffer.buffer,
      this.buffer.byteOffset,
      this.buffer.byteLength
    ).getUint32(this.offset, false);
    this.offset += 4;
    return value;
  }

  readFloat64() {
    this.ensure(8);
    const value = new DataView(
      this.buffer.buffer,
      this.buffer.byteOffset,
      this.buffer.byteLength
    ).getFloat64(this.offset, false);
    this.offset += 8;
    return value;
  }
}
