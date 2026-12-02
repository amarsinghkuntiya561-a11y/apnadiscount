# ApnaDiscount Security Specification

## 1. Data Invariants
- **Deals (`/deals/{dealId}`)**: Publicly readable (`get`, `list`). Only verified, authorized admins (`isAdmin()`) may create, update, or delete deals. Every deal must specify a valid store (`Amazon` or `Flipkart`), valid category (`Mobiles`, `Laptops`, `TVs`, `Electronics`, `Home Appliances`, `Fashion`, `Accessories`), an `http://` or `https://` affiliate URL, bounded string lengths, and truthful pricing (`mrp >= dealPrice` when `pricingMode == 'verified'`). `createdBy` must equal `request.auth.uid` on create and remain immutable on update. `createdAt` must equal `request.time` on create and remain immutable on update.
- **Settings (`/settings/{settingId}`)**: Only `/settings/affiliate` is publicly readable (`get`) for applying affiliate tags to Buy Now links; no `list` access is granted. Only verified, authorized admins may write to `/settings/affiliate`.
- **Inquiries (`/inquiries/{inquiryId}`)**: Public visitors may `create` an inquiry with `resolved == false`, bounded fields, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Because inquiries contain PII (`name`, `email`, `message`), `get`, `list`, `update`, and `delete` are strictly restricted to authorized admins.
- **Admin Gate (`/admin_gate/{gateId}`) & Admins (`/admins/{adminUid}`)**: Strictly restricted to authorized admins (`isAdmin()`). Unauthenticated and non-admin users receive `PERMISSION_DENIED` on all reads and writes.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `create` on `/deals/deal-1` (fails `isAdmin()`).
2. Authenticated non-admin `create` on `/deals/deal-2` (fails `isAdmin()`).
3. Admin `create` on `/deals/deal-3` with `email_verified: false` (fails `email_verified == true`).
4. Admin `create` on `/deals/deal-4` with shadow field `isVerified: true` (fails `hasOnly(...)`).
5. Admin `create` on `/deals/deal-5` with `affiliateUrl: "javascript:alert(1)"` (fails regex `^https?://`).
6. Admin `create` on `/deals/deal-6` with fake inflated discount `dealPrice: 50000, mrp: 20000` (fails `mrp >= dealPrice`).
7. Admin `create` on `/deals/deal-7` with `createdBy: "someone-else"` (fails `createdBy == request.auth.uid`).
8. Admin `update` on `/deals/deal-1` changing `createdAt` or `createdBy` (fails immutability check).
9. Unauthenticated `get` or `list` on `/inquiries` (fails PII isolation).
10. Unauthenticated `create` on `/inquiries/inq-1` with `resolved: true` (fails `resolved == false` invariant).
11. Authenticated non-admin `update` on `/settings/affiliate` (fails `isAdmin()`).
12. Authenticated non-admin `get` on `/admin_gate/status` or `create` on `/admins/hackerUid` (fails `isAdmin()`).
