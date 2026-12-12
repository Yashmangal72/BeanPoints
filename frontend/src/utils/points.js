// Helpers for the Record Purchase screen. The earning RULES come from the backend
// (GET /api/purchases/earning-rules); these functions only apply them for the live preview.
// The real calculation is always done again on the server when the purchase is saved.

// Keeps only what a rupee amount can contain: digits, one dot, at most 2 decimals.
//   "12a3.456" -> "123.45"
export function sanitizeAmount(value) {
  const cleaned = value.replace(/[^\d.]/g, '');
  const dot = cleaned.indexOf('.');
  if (dot === -1) return cleaned.slice(0, 10);

  const whole = cleaned.slice(0, dot).slice(0, 10);
  const decimals = cleaned.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  return `${whole}.${decimals}`;
}

// "320.5" -> 32050 (paise, a whole number, so there are no floating point surprises)
// Returns null when the text is not a valid amount.
export function toPaise(text) {
  const value = String(text).trim();
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(value)) return null;

  const [rupees = '', paise = ''] = value.split('.');
  return Number(rupees || '0') * 100 + Number(paise.padEnd(2, '0'));
}

/*
 * Same steps as the backend:
 *   1. below the minimum purchase amount -> 0 points
 *   2. base  = floor(amount x pointsPerBlock / amountPerBlock)
 *   3. total = floor(base x the member's tier multiplier)
 *   4. bonus = total - base   (what the tier multiplier added)
 *
 * Returns null while the amount is empty/invalid or the rules have not loaded yet.
 */
export function calculatePoints(amountText, rules, tier) {
  const paise = toPaise(amountText);
  if (paise === null || !rules) return null;

  const multiplier = Number(rules.tierMultipliers?.[tier] ?? 1);

  if (paise < Math.round(Number(rules.minPurchaseAmount) * 100)) {
    return { base: 0, bonus: 0, total: 0, multiplier, belowMinimum: paise > 0 };
  }

  const base = Math.floor((paise * rules.pointsPerBlock) / (Number(rules.amountPerBlock) * 100));

  // Whole numbers only (multiplier in thousandths) so 1.2 x 25 can never come out as 29.999...
  const scaled = base * Math.round(multiplier * 1000);
  const total = (scaled - (scaled % 1000)) / 1000;

  return { base, bonus: total - base, total, multiplier, belowMinimum: false };
}

// 1.2 -> "1.2x"   1 -> "1x"
export const formatMultiplier = (multiplier) => `${Number(multiplier)}x`;