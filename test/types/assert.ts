/** True when A and B are the same type, telling `any` apart from every other type. */
export type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

/** Fails to compile unless its type argument is `true`. These files are type-checked, never run. */
export declare function assert<T extends true>(): void;
