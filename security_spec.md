# Security Specification — For Hilu Only

## 1. Data Invariants
1. **Strict Owner Isolation**: Every document lives beneath `/users/{userId}` and carries `ownerId == userId`. No user can read, list, create, update, or delete another user's health data.
2. **Verified Authentication**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Zero Shadow Fields**: Document creation strictly validates `keys().hasAll(...) && keys().hasOnly(...)`; updates validate `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
4. **Immutable Ownership & Temporal Integrity**: `ownerId` and `createdAt` cannot change after creation. Server time (`request.time`) is required for `createdAt` on create and `updatedAt` on create/update.
5. **Bounded Payloads**: Every string enforces `.size()` limits, every array enforces `.size() <= MAX` and checks element type when non-empty, and every document ID matches `^[a-zA-Z0-9_\-]+$` (length `<= 128`).
6. **Parent Integrity**: Every subcollection document creation checks `exists(/databases/$(database)/documents/users/$(userId))`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice/cycles/c1`.
2. Unverified email token (`email_verified: false`) writing to `/users/alice/dailyLogs/2026-12-29`.
3. Cross-user read: Bob (`uid: bob`) reading `/users/alice/journal/j1`.
4. Cross-user list: Bob listing `/users/alice/cycles`.
5. Identity spoofing on create: Alice creating `/users/alice/cycles/c1` with `ownerId: "bob"`.
6. Shadow field injection: Alice creating a journal entry with `{ isAdmin: true }`.
7. Ownership hijack on update: Alice updating `ownerId` on an existing cycle record.
8. Forged timestamp: Alice creating a daily log with client timestamp `createdAt: 2020-01-01`.
9. Oversized payload: Alice injecting a 10,000-character string into `notes` (limit 1,500).
10. Unbounded array poisoning: Alice submitting 50 items inside `dailyLogs.symptoms` (limit 16).
11. Path ID poisoning: Alice creating `/users/alice/cycles/bad$id with spaces!`.
12. Value poisoning on update: Alice updating `painLevel` to a string `"severe"` instead of a number `0..10`.
