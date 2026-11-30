type Tree = { [k: string]: string | Tree };

const BLOCKED = new Set(["__proto__", "prototype", "constructor"]);

/**
 * Applies admin text overrides to the message files. Only keys that already exist are replaced,
 * so a typo in the editor cannot add stray branches to the messages.
 */
export function applyOverrides<T extends Tree>(base: T, overrides: { key: string; value: string }[]): T {
  const out = structuredClone(base) as Tree;
  for (const { key, value } of overrides) {
    const parts = key.split(".");
    if (parts.some((p) => BLOCKED.has(p))) continue;
    let node: Tree | string = out;
    for (let i = 0; i < parts.length - 1; i++) {
      if (typeof node !== "object" || !Object.prototype.hasOwnProperty.call(node, parts[i])) {
        node = "";
        break;
      }
      node = (node as Tree)[parts[i]];
    }
    const last = parts[parts.length - 1];
    if (typeof node === "object" && Object.prototype.hasOwnProperty.call(node, last) && typeof node[last] === "string") {
      node[last] = value;
    }
  }
  return out as T;
}

/** Flattens messages into dotted keys, in file order, for the text editor. */
export function flatten(tree: Tree, prefix = ""): { key: string; value: string }[] {
  return Object.entries(tree).flatMap(([k, v]) => (typeof v === "string" ? [{ key: prefix + k, value: v }] : flatten(v, `${prefix}${k}.`)));
}
