/** Loads a compiled Node-API addon by its path, outside a bundler's reach. */
export function loadAddon<T>(path: string): T {
  const module = { exports: {} as T };
  process.dlopen(module, path);
  return module.exports;
}
