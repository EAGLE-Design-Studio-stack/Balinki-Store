# Security Specification — Balinki Gift And Toys

## 1. Data Invariants
1. Catalog collections (`storeSettings`, `categories`, `banners`, `products`) are publicly readable but writable strictly by verified admins.
2. User profiles (`/users/{userId}`) and saved addresses (`/users/{userId}/addresses/{addressId}`) contain PII and are readable/writable strictly by the owning authenticated UID or verified admin.
3. Orders (`/orders/{orderId}`) contain PII and financial totals. List queries are enforced rule-side (`resource.data.userId == request.auth.uid || isAdmin()`).
4. Order creation must start in `status == "Order Placed"`, match `request.auth.uid`, and set `createdAt == request.time` and `updatedAt == request.time`.
5. Terminal order statuses (`Delivered`, `Cancelled`) cannot be mutated by non-admins.
6. Product `categories` array is strictly bounded (`1..10`) and `items` on orders is bounded (`1..30`).
7. Admin identity requires `request.auth.token.email_verified == true` when matching the bootstrapped admin email or existence in `/admins/{uid}`.
8. No client may create or edit `/admins/{uid}` documents.

## 2. The Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Write to `/products/p1` with `email: "chandanpandit.1437@gmail.com"`, `email_verified: false`.
2. **Non-Admin Catalog Write**: Authenticated customer creates `/products/fake` or edits `/storeSettings/main`.
3. **Shadow Field Injection on Product**: Admin writes `/products/p1` with extra field `isFeaturedHack: true`.
4. **Cross-User PII Read**: User A reads `/users/userB` or `/users/userB/addresses/addr1`.
5. **Blanket Order List Scrape**: User A runs unbounded `getDocs(collection(db, "orders"))` without `where("userId", "==", userA)`.
6. **Order Identity Spoof**: User A creates `/orders/o1` with `userId: "userB"`.
7. **Order Status Shortcut on Create**: User A creates `/orders/o1` with `status: "Delivered"`.
8. **Customer Status Escalation**: User A updates `/orders/o1` status from `"Order Placed"` to `"Delivered"`.
9. **Terminal State Reopen**: User A updates a `"Delivered"` order back to `"Cancelled"`.
10. **ID Poisoning**: Write `/products/<200-char junk string>` or `/orders/bad$id!`.
11. **Forged Timestamp**: Create `/orders/o1` with client-picked `createdAt` instead of `request.time`.
12. **Self-Assigned Admin**: Authenticated user writes `/admins/<ownUid>`.
