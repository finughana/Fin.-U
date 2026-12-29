export const cedis = (p) => `GH₵${(p / 100).toLocaleString('en-GH', { minimumFractionDigits: 2 })}`;
