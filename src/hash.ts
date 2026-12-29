const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/**
 * Returns the 8-character hex FNV-1a hash of the UTF-8 bytes of `input`.
 *
 * Used to derive deterministic default entry IDs. It detects accidental
 * collisions only; it is not a cryptographic hash.
 */
export function hashSource(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let hash = FNV_OFFSET_BASIS;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
