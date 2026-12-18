/**
 * Security Rules Adversarial Test Suite Specification
 * Verifies the 12 Dirty Dozen payloads against firestore.rules invariants.
 */

export const DIRTY_DOZEN_CASES = [
  {
    name: 'Cross-user bookmark read',
    path: '/users/userB/bookmarks/dhaka',
    actor: { uid: 'userA', email_verified: true },
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Cross-user bookmark write',
    path: '/users/userB/bookmarks/dhaka',
    actor: { uid: 'userA', email_verified: true },
    operation: 'create',
    payload: { userId: 'userB', districtId: 'dhaka', districtNameBn: 'ঢাকা', divisionBn: 'ঢাকা' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Shadow field injection on bookmark',
    path: '/users/userA/bookmarks/dhaka',
    actor: { uid: 'userA', email_verified: true },
    operation: 'create',
    payload: { userId: 'userA', districtId: 'dhaka', districtNameBn: 'ঢাকা', divisionBn: 'ঢাকা', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Spoofed createdAt timestamp on booking',
    path: '/users/userA/bookings/bk_1',
    actor: { uid: 'userA', email_verified: true },
    operation: 'create',
    payload: { createdAt: '1970-01-01T00:00:00Z', status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Oversized district slug poisoning',
    path: `/users/userA/bookmarks/${'a'.repeat(100)}`,
    actor: { uid: 'userA', email_verified: true },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unverified email write attempt',
    path: '/users/userA/bookmarks/sylhet',
    actor: { uid: 'userA', email_verified: false },
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Booking created directly as cancelled',
    path: '/users/userA/bookings/bk_2',
    actor: { uid: 'userA', email_verified: true },
    operation: 'create',
    payload: { status: 'cancelled' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Reactivating a cancelled booking',
    path: '/users/userA/bookings/bk_cancelled',
    actor: { uid: 'userA', email_verified: true },
    operation: 'update',
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Mutating totalPriceBdt during booking cancellation',
    path: '/users/userA/bookings/bk_confirmed',
    actor: { uid: 'userA', email_verified: true },
    operation: 'update',
    payload: { status: 'cancelled', totalPriceBdt: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Quiz attempt with score exceeding totalQuestions',
    path: '/users/userA/quizAttempts/qa_1',
    actor: { uid: 'userA', email_verified: true },
    operation: 'create',
    payload: { score: 9, totalQuestions: 5, percentage: 180 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unauthorized list query on another user bookings',
    path: '/users/userB/bookings',
    actor: { uid: 'userA', email_verified: true },
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Oversized specialRequests on booking',
    path: '/users/userA/bookings/bk_3',
    actor: { uid: 'userA', email_verified: true },
    operation: 'create',
    payload: { specialRequests: 'x'.repeat(350) },
    expected: 'PERMISSION_DENIED',
  },
] as const;
