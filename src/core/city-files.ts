/** Set by vite.config.ts: a fingerprint of what is in each file of `public/city`. */
declare const __CITY_HASHES__: Readonly<Record<string, string>>;

/** Whether there is such a file in `public/city`. */
export const hasCityFile = (name: string): boolean => name in __CITY_HASHES__;

/**
 * The address of a file from `public/city`, with its fingerprint. A map only makes sense with the
 * pictures it was built with, and a browser may keep any of them for days. With the fingerprint a
 * changed file has a new address, so an old picture is never put together with a new map.
 */
export function cityFile(name: string): string {
  const hash = __CITY_HASHES__[name];
  if (!hash) throw new Error(`There is no ${name} in public/city`);
  return `city/${name}?v=${hash}`;
}
