# Security Specification — SHAHEEN MOBILE CENTER (Firestore)

## 1. Data Invariants
1. A `/users/{userId}` document can only be created by the verified owner (`request.auth.uid == userId`) with `role == 'customer'`, `dealerStatus == 'none'`, and `sellerStatus == 'none'`. Self-escalation to `admin`, `dealer`, or `seller` is forbidden.
2. Public storefront data (`/store/settings`, `/banners`, `/categories`, `/products`, `/news`, `/reviews`, `/seller_profiles`) contains zero private customer PII (emails, home addresses, phones, CNICs).
3. Private documents containing PII (`/users`, `/orders`, `/quotations`, `/withdrawals`, `/messages`, `/newsletter`) enforce strict `isOwner` or `isAdmin` read/list gates — never blanket `isSignedIn()`.
4. All document IDs match `^[a-zA-Z0-9_\-]+$` and are bounded to `<= 128` characters.
5. Every string and array field is bounded by explicit `.size()` limits to prevent 1MB blob injection / denial-of-wallet attacks. Base64 images must not be written into Firestore documents.
6. All `createdAt` and `updatedAt` timestamps on server-validated writes must equal `request.time`.
7. Orders created by clients must start with `status == 'Pending'` and `paymentStatus == 'Pending'`, and `userId == request.auth.uid`. Terminal order states (`Delivered`, `Cancelled`) cannot be mutated by non-admins.
8. Only an admin (`shaheenmobileinovice@gmail.com` with `email_verified == true` or `/admins/{uid}` document) can modify `/store/settings`, `/banners`, `/categories`, `/news`, dealer/seller approvals, commission rates, or withdrawal statuses.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Escalation**: Creating `/users/attacker` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Ghost/Shadow Field**: Creating `/orders/ord1` with extra field `isPaid: true`. Expected: `PERMISSION_DENIED`.
3. **Spoofed Email Admin**: Signed in with `email: "shaheenmobileinovice@gmail.com"` and `email_verified: false` updating `/store/settings`. Expected: `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated user A reading `/users/userB`. Expected: `PERMISSION_DENIED`.
5. **Unscoped List Query**: Authenticated user A listing `/orders` without `where('userId', '==', userA)`. Expected: `PERMISSION_DENIED`.
6. **Price/Status Shortcutting**: Creating `/orders/ord2` with `status: "Delivered"` or `paymentStatus: "Paid"`. Expected: `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Creating `/orders/ord3` with client-provided `createdAt: "2020-01-01"`. Expected: `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating `/products/` with a 200-char ID containing spaces/slashes. Expected: `PERMISSION_DENIED`.
9. **Terminal State Mutation**: Non-admin updating an order already in `status: "Delivered"`. Expected: `PERMISSION_DENIED`.
10. **Non-Owner Product Edit**: Seller B updating Seller A's product doc. Expected: `PERMISSION_DENIED`.
11. **Unbounded Array / Blob Injection**: Creating a product with `images` array of 20 items or 100KB string. Expected: `PERMISSION_DENIED`.
12. **Client Admin Doc Write**: User attempting to write `/admins/{uid}` directly. Expected: `PERMISSION_DENIED`.
