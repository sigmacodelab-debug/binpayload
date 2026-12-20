export type SigmaTypedArray =
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | Float32Array
  | Float64Array
  | BigInt64Array
  | BigUint64Array;

export type SigmaObject = {
  [key: string]: SigmaValue;
};

export type SigmaValue =
  | null
  | undefined
  | boolean
  | number
  | string
  | bigint
  | Date
  | ArrayBuffer
  | SigmaTypedArray
  | SigmaValue[]
  | SigmaObject
  | Map<SigmaValue, SigmaValue>
  | Set<SigmaValue>;

export declare function encodeSigmaCode(
  value: SigmaValue
): Uint8Array;

export declare function decodeSigmaCode(
  payload: Uint8Array
): SigmaValue;