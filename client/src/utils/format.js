export function formatMoney(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value || 0));
}

export function formatDate(value) {
  if (!value) return 'Not set';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not set' : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeRemaining(value, now = Date.now()) {
  const diff = new Date(value).getTime() - now;
  if (!Number.isFinite(diff) || diff <= 0) return 'Expired';
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h remaining`;
  return `${hours}h ${minutes}m ${seconds}s remaining`;
}
