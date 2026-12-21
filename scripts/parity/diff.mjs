/**
 * Structural comparison of two JSON-like snapshots. Returns one entry per
 * differing leaf path, so a report names exactly what changed.
 */
export function diffJson(a, b, path = "$", out = []) {
  if (Object.is(a, b)) return out;
  const typeA = Array.isArray(a) ? "array" : a === null ? "null" : typeof a;
  const typeB = Array.isArray(b) ? "array" : b === null ? "null" : typeof b;
  if (typeA !== typeB || (typeA !== "object" && typeA !== "array")) {
    out.push({ path, baseline: a, candidate: b });
    return out;
  }
  if (typeA === "array") {
    const length = Math.max(a.length, b.length);
    for (let i = 0; i < length; i++) {
      if (i >= a.length)
        out.push({ path: `${path}[${i}]`, baseline: undefined, candidate: b[i] });
      else if (i >= b.length)
        out.push({ path: `${path}[${i}]`, baseline: a[i], candidate: undefined });
      else diffJson(a[i], b[i], `${path}[${i}]`, out);
    }
    return out;
  }
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  for (const key of keys) {
    if (!(key in a))
      out.push({ path: `${path}.${key}`, baseline: undefined, candidate: b[key] });
    else if (!(key in b))
      out.push({ path: `${path}.${key}`, baseline: a[key], candidate: undefined });
    else diffJson(a[key], b[key], `${path}.${key}`, out);
  }
  return out;
}
