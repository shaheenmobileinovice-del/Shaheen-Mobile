export function formatPKR(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  return `PKR ${rounded.toLocaleString('en-PK')}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateCode(prefix: string): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${rand}`;
}

export function calculateDiscountPercent(current: number, previous?: number): number {
  if (!previous || previous <= current) return 0;
  return Math.round(((previous - current) / previous) * 100);
}

/**
 * Normalizes a WhatsApp number only when the store owner has configured real digits.
 * Returns null if still using a placeholder so the app never invents a fake number.
 */
export function getCleanWhatsAppNumber(raw: string): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('03')) {
    digits = `92${digits.slice(1)}`;
  }
  if (digits.length < 10) return null;
  return digits;
}

export function buildWhatsAppLink(rawPhone: string, message: string): string | null {
  const clean = getCleanWhatsAppNumber(rawPhone);
  if (!clean) return null;
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}
