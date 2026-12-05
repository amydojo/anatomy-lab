// Growable typed columns for recordings. A checkpoint used to re-box every plain-array column into a
// typed array (Float32Array.from over ~2.6 M camera values at 10 min); a typed column stores values
// already rounded exactly as Float32Array.from / Float64Array.from would, so a snapshot is one memcpy
// and the recorded output is byte-identical. Offers push(value), length, get(i) and the snapshot.
export function growCol(Type, capacity = 1024) {
  let a = new Type(capacity), n = 0;
  return {
    push(v) { if (n === a.length) { const b = new Type(a.length * 2); b.set(a); a = b; } a[n++] = v; return n; },
    get length() { return n; },
    get(i) { return i >= 0 && i < n ? a[i] : undefined; },
    typed(Out = Type) { return Out === Type ? a.slice(0, n) : new Out(a.subarray(0, n)); },   // a different output type converts natively
    dropFront(k) { if (k <= 0) return; a.copyWithin(0, k, n); n -= Math.min(k, n); },
  };
}
