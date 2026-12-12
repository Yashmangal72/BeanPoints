export function transactionKind(type, description = '') {
  if (type === 'EARNED' && description.toLowerCase().startsWith('welcome')) return 'welcome';

  const kinds = {
    EARNED: 'purchase',
    REDEEMED: 'redemption',
    EXPIRED: 'expired',
    ADJUSTED: 'adjustment',
  };
  return kinds[type] ?? 'adjustment';
}

const LABELS = {
  welcome: 'Welcome bonus',
  purchase: 'Purchase',
  redemption: 'Redemption',
  expired: 'Expired',
  adjustment: 'Adjustment',
};

export function transactionTypeLabel(type, description = '') {
  return LABELS[transactionKind(type, description)];
}