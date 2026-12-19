import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export function subscribeAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export interface AuthErrorDetails {
  code: string;
  messageBn: string;
  messageEn: string;
  isCancelled: boolean;
}

export function getAuthErrorDetails(error: unknown): AuthErrorDetails {
  const errObj = error as { code?: string; message?: string } | null;
  const code = typeof errObj?.code === 'string' ? errObj.code : 'unknown';
  const hostname =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        isCancelled: false,
        messageBn: `এই ডোমেইনটি (${hostname}) Firebase Auth-এ অনুমোদিত নয়। Firebase Console → Authentication → Settings → Authorized domains-এ "${hostname}" যোগ করুন।`,
        messageEn: `This domain (${hostname}) is not authorized for Firebase Sign-In. Add "${hostname}" under Firebase Console → Authentication → Settings → Authorized domains.`,
      };
    case 'auth/popup-blocked':
      return {
        code,
        isCancelled: false,
        messageBn:
          'ব্রাউজার লগইন পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিন অথবা অ্যাপটি নতুন ট্যাবে খুলে আবার চেষ্টা করুন।',
        messageEn:
          'Sign-in popup was blocked by your browser. Allow popups for this site or open the app in a new tab and try again.',
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        isCancelled: true,
        messageBn: 'লগইন সম্পন্ন হওয়ার আগেই পপ-আপ উইন্ডো বন্ধ হয়ে গেছে। আবার চেষ্টা করুন।',
        messageEn: 'The sign-in popup was closed before completing login. Please try again.',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        isCancelled: true,
        messageBn: 'আগের লগইন পপ-আপটি এখনো খোলা আছে। সেটি ব্যবহার করুন অথবা বন্ধ করে আবার চেষ্টা করুন।',
        messageEn: 'A sign-in popup is already open. Complete or close it before trying again.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        isCancelled: false,
        messageBn:
          'Firebase Console-এ Google Sign-In চালু নেই। Authentication → Sign-in method থেকে Google সক্রিয় করুন।',
        messageEn:
          'Google Sign-In is disabled in Firebase Console. Enable Google under Authentication → Sign-in method.',
      };
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return {
        code,
        isCancelled: false,
        messageBn:
          'এই ব্রাউজার বা ইন-অ্যাপ ভিউতে কুকি/স্টোরেজ সীমাবদ্ধ। অ্যাপটি Chrome বা Safari-এর নতুন ট্যাবে খুলে লগইন করুন।',
        messageEn:
          'Cookies or storage are blocked in this embedded browser. Open the app in a new Chrome or Safari tab to sign in.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        isCancelled: false,
        messageBn: 'নেটওয়ার্ক সমস্যার কারণে গুগল লগইন ব্যর্থ হয়েছে। ইন্টারনেট সংযোগ বা অ্যাড-ব্লকার চেক করে আবার চেষ্টা করুন।',
        messageEn: 'Network error during Google Sign-In. Check your connection or ad-blocker and try again.',
      };
    case 'auth/internal-error':
      return {
        code,
        isCancelled: false,
        messageBn:
          'গুগল লগইনে অভ্যন্তরীণ ত্রুটি হয়েছে। থার্ড-পার্টি কুকি চালু আছে কিনা দেখুন এবং নতুন ট্যাবে খুলে চেষ্টা করুন।',
        messageEn:
          'Internal error during Google Sign-In. Ensure third-party cookies are allowed or try opening in a new tab.',
      };
    default:
      return {
        code,
        isCancelled: false,
        messageBn: `গুগল লগইন সম্পন্ন হয়নি (${code})। আবার চেষ্টা করুন অথবা নতুন ট্যাবে অ্যাপটি খুলুন।`,
        messageEn: `Google Sign-In failed (${code}). Please try again or open the app in a new tab.`,
      };
  }
}

export async function signInWithGoogle(): Promise<User> {
  // Keep signInWithPopup synchronous with the user click gesture (no awaits before it)
  // so browsers do not block the popup as non-user-initiated.
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export interface SavedBookmarkRecord {
  userId: string;
  districtId: string;
  districtNameBn: string;
  divisionBn: string;
  createdAt?: string;
}

export interface HotelBookingRecord {
  id: string;
  userId: string;
  districtId: string;
  districtNameBn: string;
  hotelId: string;
  hotelName: string;
  roomType: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  rooms: number;
  totalPriceBdt: number;
  guestName: string;
  contactPhone: string;
  specialRequests?: string;
  status: 'confirmed' | 'cancelled';
  createdAt?: string;
}

export interface QuizAttemptRecord {
  id: string;
  userId: string;
  districtId: string;
  districtNameBn: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  createdAt?: string;
}

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function fetchUserBookmarks(userId: string): Promise<SavedBookmarkRecord[]> {
  const path = `users/${userId}/bookmarks`;
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(64),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId),
        districtId: String(data.districtId),
        districtNameBn: String(data.districtNameBn),
        divisionBn: String(data.divisionBn),
        createdAt: formatTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addBookmarkToFirestore(
  userId: string,
  districtId: string,
  districtNameBn: string,
  divisionBn: string,
): Promise<void> {
  const path = `users/${userId}/bookmarks/${districtId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'bookmarks', districtId), {
      userId,
      districtId: districtId.slice(0, 64),
      districtNameBn: districtNameBn.slice(0, 80),
      divisionBn: divisionBn.slice(0, 60),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeBookmarkFromFirestore(
  userId: string,
  districtId: string,
): Promise<void> {
  const path = `users/${userId}/bookmarks/${districtId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'bookmarks', districtId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserBookings(userId: string): Promise<HotelBookingRecord[]> {
  const path = `users/${userId}/bookings`;
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(50),
    );
    const snap = await getDocs(q);
    const items: HotelBookingRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        districtId: String(data.districtId),
        districtNameBn: String(data.districtNameBn),
        hotelId: String(data.hotelId),
        hotelName: String(data.hotelName),
        roomType: String(data.roomType),
        checkIn: String(data.checkIn),
        checkOut: String(data.checkOut),
        guests: Number(data.guests),
        rooms: Number(data.rooms),
        totalPriceBdt: Number(data.totalPriceBdt),
        guestName: String(data.guestName),
        contactPhone: String(data.contactPhone),
        specialRequests: data.specialRequests ? String(data.specialRequests) : undefined,
        status: data.status === 'cancelled' ? 'cancelled' : 'confirmed',
        createdAt: formatTimestamp(data.createdAt),
      };
    });
    return items.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBookingInFirestore(
  userId: string,
  input: Omit<HotelBookingRecord, 'id' | 'userId' | 'status' | 'createdAt'>,
): Promise<string> {
  const bookingId = `bk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${userId}/bookings/${bookingId}`;
  const payload: Record<string, unknown> = {
    userId,
    districtId: input.districtId.slice(0, 64),
    districtNameBn: input.districtNameBn.slice(0, 80),
    hotelId: input.hotelId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80),
    hotelName: input.hotelName.slice(0, 120),
    roomType: input.roomType.slice(0, 80),
    checkIn: input.checkIn.slice(0, 20),
    checkOut: input.checkOut.slice(0, 20),
    guests: Math.max(1, Math.min(20, Math.round(input.guests))),
    rooms: Math.max(1, Math.min(10, Math.round(input.rooms))),
    totalPriceBdt: Math.max(500, Math.min(5000000, Math.round(input.totalPriceBdt))),
    guestName: input.guestName.trim().slice(0, 100),
    contactPhone: input.contactPhone.trim().slice(0, 24),
    status: 'confirmed',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.specialRequests && input.specialRequests.trim().length > 0) {
    payload.specialRequests = input.specialRequests.trim().slice(0, 300);
  }

  try {
    await setDoc(doc(db, 'users', userId, 'bookings', bookingId), payload);
    return bookingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelBookingInFirestore(
  userId: string,
  bookingId: string,
): Promise<void> {
  const path = `users/${userId}/bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'bookings', bookingId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserQuizAttempts(userId: string): Promise<QuizAttemptRecord[]> {
  const path = `users/${userId}/quizAttempts`;
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(50),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        districtId: String(data.districtId),
        districtNameBn: String(data.districtNameBn),
        score: Number(data.score),
        totalQuestions: Number(data.totalQuestions),
        percentage: Number(data.percentage),
        createdAt: formatTimestamp(data.createdAt),
      };
    });
    return items.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveQuizAttemptInFirestore(
  userId: string,
  input: Omit<QuizAttemptRecord, 'id' | 'userId' | 'createdAt'>,
): Promise<string> {
  const attemptId = `qa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${userId}/quizAttempts/${attemptId}`;
  const totalQuestions = Math.max(1, Math.min(20, Math.round(input.totalQuestions)));
  const score = Math.max(0, Math.min(totalQuestions, Math.round(input.score)));
  const percentage = Math.max(0, Math.min(100, Math.round((score / totalQuestions) * 100)));

  try {
    await setDoc(doc(db, 'users', userId, 'quizAttempts', attemptId), {
      userId,
      districtId: input.districtId.slice(0, 64),
      districtNameBn: input.districtNameBn.slice(0, 80),
      score,
      totalQuestions,
      percentage,
      createdAt: serverTimestamp(),
    });
    return attemptId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface DistrictReviewRecord {
  id: string;
  userId: string;
  districtId: string;
  authorName: string;
  rating: number;
  comment: string;
  visitedSpot?: string;
  visitSeason?: string;
  createdAt?: string;
  localPhotoDataUrl?: string;
}

export async function fetchDistrictReviews(districtId: string): Promise<DistrictReviewRecord[]> {
  const path = `districts/${districtId}/reviews`;
  try {
    const q = query(
      collection(db, path),
      where('districtId', '==', districtId),
      limit(30),
    );
    const snap = await getDocs(q);
    const items: DistrictReviewRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        districtId: String(data.districtId),
        authorName: String(data.authorName),
        rating: Number(data.rating),
        comment: String(data.comment),
        visitedSpot: data.visitedSpot ? String(data.visitedSpot) : undefined,
        visitSeason: data.visitSeason ? String(data.visitSeason) : undefined,
        createdAt: formatTimestamp(data.createdAt),
      };
    });
    return items.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createDistrictReviewInFirestore(
  userId: string,
  input: {
    districtId: string;
    authorName: string;
    rating: number;
    comment: string;
    visitedSpot?: string;
    visitSeason?: string;
  },
): Promise<string> {
  const reviewId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const safeDistrictId = input.districtId.replace(/[^a-z0-9-]/g, '').slice(0, 64);
  const path = `districts/${safeDistrictId}/reviews/${reviewId}`;
  const payload: Record<string, unknown> = {
    userId,
    districtId: safeDistrictId,
    authorName: input.authorName.trim().slice(0, 60) || 'ভ্রমণকারী',
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    comment: input.comment.trim().slice(0, 500),
    createdAt: serverTimestamp(),
  };
  if (input.visitedSpot && input.visitedSpot.trim().length > 0) {
    payload.visitedSpot = input.visitedSpot.trim().slice(0, 80);
  }
  if (input.visitSeason && input.visitSeason.trim().length > 0) {
    payload.visitSeason = input.visitSeason.trim().slice(0, 40);
  }

  try {
    await setDoc(doc(db, 'districts', safeDistrictId, 'reviews', reviewId), payload);
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDistrictReviewFromFirestore(
  districtId: string,
  reviewId: string,
): Promise<void> {
  const path = `districts/${districtId}/reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'districts', districtId, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export type SyncedHolderFont = 'galada' | 'tiro' | 'noto';

export interface UserPassportRecord {
  userId: string;
  visitedIds: string[];
  foodTastedIds: string[];
  holderName: string;
  holderFont: SyncedHolderFont;
  updatedAt?: string;
}

export interface UserDiaryNoteRecord {
  userId: string;
  districtId: string;
  note: string;
  date: string;
  updatedAt?: string;
}

export interface LeaderboardEntryRecord {
  userId: string;
  displayName: string;
  visitedCount: number;
  rankTitleBn: string;
  badgesCount: number;
  updatedAt?: string;
}

export async function fetchUserPassport(userId: string): Promise<UserPassportRecord | null> {
  const path = `users/${userId}/profile/passport`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'profile', 'passport'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const fontRaw = String(data.holderFont || 'galada');
    const holderFont: SyncedHolderFont =
      fontRaw === 'tiro' || fontRaw === 'noto' ? fontRaw : 'galada';
    return {
      userId: String(data.userId),
      visitedIds: Array.isArray(data.visitedIds)
        ? data.visitedIds.slice(0, 64).map((x) => String(x))
        : [],
      foodTastedIds: Array.isArray(data.foodTastedIds)
        ? data.foodTastedIds.slice(0, 64).map((x) => String(x))
        : [],
      holderName: typeof data.holderName === 'string' ? data.holderName.slice(0, 60) : '',
      holderFont,
      updatedAt: formatTimestamp(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPassport(
  userId: string,
  input: {
    visitedIds: string[];
    foodTastedIds: string[];
    holderName: string;
    holderFont: SyncedHolderFont;
  },
): Promise<void> {
  const path = `users/${userId}/profile/passport`;
  const visitedClean = Array.from(new Set(input.visitedIds))
    .map((id) => id.replace(/[^a-z0-9-]/g, '').slice(0, 64))
    .filter(Boolean)
    .slice(0, 64);
  const foodClean = Array.from(new Set(input.foodTastedIds))
    .map((id) => id.replace(/[^a-z0-9-]/g, '').slice(0, 64))
    .filter(Boolean)
    .slice(0, 64);

  try {
    await setDoc(doc(db, 'users', userId, 'profile', 'passport'), {
      userId,
      visitedIds: visitedClean,
      foodTastedIds: foodClean,
      holderName: input.holderName.trim().slice(0, 60),
      holderFont: input.holderFont,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserDiaryNotes(userId: string): Promise<UserDiaryNoteRecord[]> {
  const path = `users/${userId}/diary`;
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(64),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId),
        districtId: String(data.districtId),
        note: typeof data.note === 'string' ? data.note : '',
        date: typeof data.date === 'string' ? data.date : '',
        updatedAt: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserDiaryNote(
  userId: string,
  districtId: string,
  input: { note: string; date: string },
): Promise<void> {
  const safeDistrictId = districtId.replace(/[^a-z0-9-]/g, '').slice(0, 64);
  const path = `users/${userId}/diary/${safeDistrictId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'diary', safeDistrictId), {
      userId,
      districtId: safeDistrictId,
      note: input.note.trim().slice(0, 600),
      date: input.date.trim().slice(0, 32),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserDiaryNote(
  userId: string,
  districtId: string,
): Promise<void> {
  const safeDistrictId = districtId.replace(/[^a-z0-9-]/g, '').slice(0, 64);
  const path = `users/${userId}/diary/${safeDistrictId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'diary', safeDistrictId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertLeaderboardEntry(
  userId: string,
  input: {
    displayName: string;
    visitedCount: number;
    rankTitleBn: string;
    badgesCount: number;
  },
): Promise<void> {
  const path = `leaderboard/${userId}`;
  try {
    await setDoc(doc(db, 'leaderboard', userId), {
      userId,
      displayName: input.displayName.trim().slice(0, 60) || 'ভ্রমণকারী',
      visitedCount: Math.max(0, Math.min(64, Math.round(input.visitedCount))),
      rankTitleBn: input.rankTitleBn.trim().slice(0, 60) || 'নবীন ভ্রমণকারী',
      badgesCount: Math.max(0, Math.min(20, Math.round(input.badgesCount))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchTopExplorers(maxItems = 12): Promise<LeaderboardEntryRecord[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('visitedCount', '>=', 0),
      where('visitedCount', '<=', 64),
      orderBy('visitedCount', 'desc'),
      limit(Math.max(1, Math.min(30, maxItems))),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId),
        displayName: String(data.displayName),
        visitedCount: Number(data.visitedCount),
        rankTitleBn: String(data.rankTitleBn),
        badgesCount: Number(data.badgesCount ?? 0),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}


