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
  getDocFromServer,
  collection,
  query,
  where,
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

export async function signInWithGoogle(): Promise<User> {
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

