declare module 'gifenc' {
  export interface GifWriter {
    writeFrame(
      index: Uint8Array,
      width: number,
      height: number,
      opts?: { palette?: number[][]; delay?: number; repeat?: number; dispose?: number },
    ): void
    finish(): void
    bytes(): Uint8Array
  }
  export function GIFEncoder(): GifWriter
  export function quantize(rgba: Uint8ClampedArray, maxColors: number, opts?: { format?: string }): number[][]
  export function applyPalette(rgba: Uint8ClampedArray, palette: number[][], format?: string): Uint8Array
}
