# Phase 0: Payload-First Security TDD Specification (`security_spec.md`)

## 1. Data Invariants

1. **Public Catalog Visibility vs. Draft Isolation**:
   - Any visitor (authenticated or unauthenticated) may read (`get` or `list`) a document in `/products/{productId}` **ONLY IF** `resource.data.status == 'published'`.
   - Draft products (`resource.data.status == 'draft'`) can ONLY be read (`get` or `list`) by an authenticated verified admin (`isAdmin()`).
2. **Seller-Only Catalog Mutation**:
   - Only a verified admin (`isAdmin()`) can `create`, `update`, or `delete` documents in `/products/{productId}`.
   - `authorId` on product creation must equal `request.auth.uid`, and `createdAt` / `authorId` / `id` are immutable on updates.
   - `createdAt` and `updatedAt` must equal `request.time`.
   - `images` list must be bounded (`images.size() >= 1 && images.size() <= 5` and `images[0] is string && images[0].size() <= 450000`).
3. **Order PII Isolation & Terminal State Locking**:
   - An order in `/orders/{orderId}` contains customer PII (`customerName`, `customerPhone`, `customerAddress`).
   - Only the order owner (`resource.data.customerId == request.auth.uid`) or a verified seller (`isAdmin()`) may `get` or `list` the order.
   - Once an order reaches a terminal state (`status == 'Delivered'` or `status == 'Cancelled'`), non-admin updates are strictly blocked.
4. **Admin Registration Guard**:
   - A verified user can register `/admins/{adminId}` only for their own UID (`adminId == request.auth.uid && incoming().uid == request.auth.uid`) and only when supplying the exact authorized nursery key (`incoming().accessKey == 'greenheaven'`).

---

## 2. The "Dirty Dozen" Payloads

1. **Payload 1 (Unauthenticated Product Creation)**: `auth = null`, creating `/products/prod-1`. Must return `PERMISSION_DENIED`.
2. **Payload 2 (Non-Admin Product Creation)**: `auth = { uid: 'user1', email: 'visitor@example.com', email_verified: true }`, creating `/products/prod-1`. Must return `PERMISSION_DENIED`.
3. **Payload 3 (Admin Spoof with Unverified Email)**: `auth = { uid: 'spoof1', email: 'abhiraj48411@gmail.com', email_verified: false }`, creating `/products/prod-1`. Must return `PERMISSION_DENIED`.
4. **Payload 4 (Shadow Field Injection on Product Create)**: Admin sending extra key `isSuperFeatured: true` to `/products/prod-1`. Must return `PERMISSION_DENIED`.
5. **Payload 5 (Public Read of Draft Product)**: Unauthenticated visitor reading `/products/prod-draft` where `status == 'draft'`. Must return `PERMISSION_DENIED`.
6. **Payload 6 (Oversized Image Array Poisoning)**: Admin sending `images` array with 10 elements (`size() > 5`). Must return `PERMISSION_DENIED`.
7. **Payload 7 (Timestamp Forgery on Product Create)**: Admin sending `createdAt` not matching `request.time`. Must return `PERMISSION_DENIED`.
8. **Payload 8 (Immutable Field Tampering on Product Update)**: Admin attempting to mutate `createdAt` or `id` during product update. Must return `PERMISSION_DENIED`.
9. **Payload 9 (Cross-User Order PII Read)**: Authenticated user `userB` attempting to `get` or `list` `/orders/ord-1` owned by `userA`. Must return `PERMISSION_DENIED`.
10. **Payload 10 (Order Creation with COD Payment Method)**: Customer attempting to create `/orders/ord-2` with `paymentMethod: 'Cash on Delivery'`. Must return `PERMISSION_DENIED`.
11. **Payload 11 (Terminal Order Mutation by Customer)**: Customer attempting to update `/orders/ord-1` after `status == 'Cancelled'` or `status == 'Delivered'`. Must return `PERMISSION_DENIED`.
12. **Payload 12 (Privilege Escalation in `/admins`)**: User attempting to create `/admins/user1` with wrong `accessKey: 'wrongpass'` or for another UID `/admins/otherUser`. Must return `PERMISSION_DENIED`.
