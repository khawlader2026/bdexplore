# Security Specification — Bangladesh 64 Districts App

## 1. Data Invariants
1. A bookmark at `/users/{userId}/bookmarks/{districtId}` can only be read, created, or deleted by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. A bookmark's `userId` must equal `request.auth.uid`, its `districtId` must match the path `{districtId}`, and `createdAt` must equal `request.time`.
3. A hotel booking at `/users/{userId}/bookings/{bookingId}` can only be read, created, or updated (cancelled) by the owner (`request.auth.uid == userId`), with `status` strictly starting as `'confirmed'` and only transitioning to `'cancelled'` (terminal state).
4. Once a booking's `status` is `'cancelled'`, no further updates are permitted.
5. Quiz attempts at `/users/{userId}/quizAttempts/{attemptId}` are immutable historical records created only by the verified owner with bounded integer scores (`0 <= score <= totalQuestions`).
6. No blanket reads (`allow read: if isSignedIn()`) or unauthenticated access are allowed anywhere.

## 2. Dirty Dozen Adversarial Payloads
1. Cross-user bookmark read (`GET /users/otherUid/bookmarks/dhaka` as `userA`) -> `PERMISSION_DENIED`
2. Cross-user bookmark write (`CREATE /users/otherUid/bookmarks/dhaka` with `userId: 'otherUid'`) -> `PERMISSION_DENIED`
3. Shadow field injection on bookmark (`{ ...valid, isAdmin: true }`) -> `PERMISSION_DENIED`
4. Client-spoofed `createdAt` timestamp on booking (`createdAt: new Date(0)`) -> `PERMISSION_DENIED`
5. Oversized ID poisoning (`districtId` > 64 chars or invalid characters) -> `PERMISSION_DENIED`
6. Unverified email write (`request.auth.token.email_verified == false`) -> `PERMISSION_DENIED`
7. Booking created directly with `status: 'cancelled'` -> `PERMISSION_DENIED`
8. Updating an already `'cancelled'` booking back to `'confirmed'` -> `PERMISSION_DENIED`
9. Updating immutable `totalPriceBdt` or `userId` during booking cancellation -> `PERMISSION_DENIED`
10. Quiz attempt with `score > totalQuestions` or negative score -> `PERMISSION_DENIED`
11. Unbound `list` query on another user's bookings -> `PERMISSION_DENIED`
12. Oversized `specialRequests` (> 300 chars) on booking -> `PERMISSION_DENIED`
