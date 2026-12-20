/**
 * Security test specification for Shaheen Mobile Center Firestore rules.
 * Run against the Firestore Emulator with @firebase/rules-unit-testing if installed locally.
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Self-Admin Escalation on /users create', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field isPaid on /orders create', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email spoofing admin on /store/settings', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII get on /users/{otherUid}', expected: 'PERMISSION_DENIED' },
  { name: 'Unscoped list query on /orders', expected: 'PERMISSION_DENIED' },
  { name: 'Client setting status=Delivered on /orders create', expected: 'PERMISSION_DENIED' },
  { name: 'Client-forged createdAt timestamp on /orders create', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized / invalid product ID poisoning', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin mutating terminal Delivered order', expected: 'PERMISSION_DENIED' },
  { name: 'Non-owner seller updating another seller product', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized images array or >1000-char image string', expected: 'PERMISSION_DENIED' },
  { name: 'Direct client write to /admins/{uid}', expected: 'PERMISSION_DENIED' },
] as const;
