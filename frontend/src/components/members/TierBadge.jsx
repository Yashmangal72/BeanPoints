import { tierLabel } from '../../utils/format.js';

// A small coloured pill: Bronze / Silver / Gold / Platinum.
// Colours live in styles/members.css (.tier-bronze, .tier-silver, ...).
export default function TierBadge({ tier }) {
  return <span className={`tier-badge tier-${String(tier).toLowerCase()}`}>{tierLabel(tier)}</span>;
}