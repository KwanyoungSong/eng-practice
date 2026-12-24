// expo-file-system 목: 메모리 안 디렉터리
export const __fs = new Map<string, Set<string>>(); // dir uri → file names
class Dir {
  uri: string;
  constructor(...parts: (string | Dir)[]) {
    this.uri = parts.map((p) => (typeof p === "string" ? p : p.uri)).join("/").replace(/\/+/g, "/");
  }
  get exists() { return __fs.has(this.uri); }
  create() { if (!__fs.has(this.uri)) __fs.set(this.uri, new Set()); }
  delete() { __fs.delete(this.uri); }
  list() { return [...(__fs.get(this.uri) ?? [])].map((n) => ({ uri: `${this.uri}/${n}`, name: n })); }
}
export const Directory = Dir;
export const Paths = { get cache() { return new Dir("file:///cache"); } };
export function __addFile(dir: string, name: string) {
  if (!__fs.has(dir)) __fs.set(dir, new Set());
  __fs.get(dir)!.add(name);
}
