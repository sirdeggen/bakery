export const clone = (v) => JSON.parse(JSON.stringify(v));
export const isInt = (n) => Number.isInteger(n);
export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const REFUSED = (tip, extra = {}) => ({ ok: false, tip, ...extra });
