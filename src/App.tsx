import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  Compass,
  MapPin,
  Search,
  Utensils,
  Bus,
  LogIn,
  LogOut,
  ArrowUpRight,
  Shuffle,
  Check,
  Route,
  X,
  LocateFixed,
  Languages,
  PhoneCall,
  Navigation,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ALL_DISTRICTS } from './data/districts';
import { DIVISIONS, DIVISION_MAP } from './data/divisions';
import { NATIONAL_HELPLINES } from './data/emergencyDirectory';
import type { District, DivisionId, HotelOption } from './data/types';
import { BangladeshMap3D } from './components/BangladeshMap3D';
import { DistrictModal } from './components/DistrictModal';
import { DistrictVisual } from './components/DistrictVisual';
import { HeroDistrictSlider } from './components/HeroDistrictSlider';
import { Tilt3DCard } from './components/Tilt3DCard';
import { BookingModal } from './components/BookingModal';
import { QuizCenter } from './components/QuizCenter';
import { BookingsAndBookmarksView } from './components/BookingsAndBookmarksView';
import { SeasonalWeatherWidget } from './components/SeasonalWeatherWidget';
import { EditorialGalleryAndFood } from './components/EditorialGalleryAndFood';
import { TravelPassportSection } from './components/TravelPassportSection';
import { TripPlannerSection } from './components/TripPlannerSection';
import { FoodPassportSection } from './components/FoodPassportSection';
import { SmartPackingChecklist } from './components/SmartPackingChecklist';
import { MonthlyTravelCalendar } from './components/MonthlyTravelCalendar';
import { DistrictCompareSection } from './components/DistrictCompareSection';
import { TravelScrapbookSection } from './components/TravelScrapbookSection';
import { TravelTimelineSection } from './components/TravelTimelineSection';
import { ExpenseSettlementTracker } from './components/ExpenseSettlementTracker';
import { FestivalGuideSection } from './components/FestivalGuideSection';
import { PermitEmergencyCardSection } from './components/PermitEmergencyCardSection';
import { MobileBottomNav, type HubTabId } from './components/MobileBottomNav';
import { DataBackupCard } from './components/DataBackupCard';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { SeasonSwitcher } from './components/SeasonSwitcher';
import { HeritageDivider } from './components/HeritageDivider';
import { AmbientSoundControl } from './components/AmbientSoundControl';
import { SectionScrollRail } from './components/SectionScrollRail';
import type { WeatherVisualKind } from './lib/liveWeather';
import { countUnlockedBadges } from './lib/explorerBadges';
import { useLanguage } from './lib/i18n';
import {
  DEFAULT_ORIGIN_DHAKA,
  computeRouteEstimate,
  findNearestDistrict,
  type OriginPoint,
} from './lib/geoDistance';
import {
  subscribeAuth,
  signInWithGoogle,
  signOutUser,
  getAuthErrorDetails,
  fetchUserBookmarks,
  addBookmarkToFirestore,
  removeBookmarkFromFirestore,
  fetchUserBookings,
  createBookingInFirestore,
  cancelBookingInFirestore,
  fetchUserQuizAttempts,
  saveQuizAttemptInFirestore,
  fetchUserPassport,
  saveUserPassport,
  upsertLeaderboardEntry,
  type AuthErrorDetails,
  type HotelBookingRecord,
  type QuizAttemptRecord,
  type SyncedHolderFont,
} from './lib/firebase';

const LOCAL_BOOKMARKS_KEY = 'bd64_bookmarks';
const LOCAL_BOOKINGS_KEY = 'bd64_bookings';
const LOCAL_QUIZ_KEY = 'bd64_quiz_attempts';
const LOCAL_VISITED_KEY = 'bd64_visited';
const LOCAL_FOOD_TASTED_KEY = 'bd64_food_tasted';
const LOCAL_TRIP_KEY = 'bd64_trip';
const LOCAL_ORIGIN_KEY = 'bd64_origin';

function getRankTitleForSync(count: number): string {
  if (count >= 64) return 'ষোলো আনা পরিব্রাজক (৬৪/৬৪)';
  if (count >= 32) return 'মহাদেশীয় অভিযাত্রী';
  if (count >= 16) return 'বাংলার রত্ন অন্বেষী';
  if (count >= 5) return 'নদীমাতৃক পথিক';
  return 'নবীন বাংলাদেশ ভ্রমণকারী';
}

type TravelTheme = 'all' | 'hills' | 'coast' | 'haor_river' | 'heritage';

const SURPRISE_GEMS = [
  'bandarban',
  'rangamati',
  'sylhet',
  'sunamganj',
  'coxs-bazar',
  'panchagarh',
  'naogaon',
  'khulna',
  'bagerhat',
  'netrokona',
  'pirojpur',
  'kushtia',
  'patuakhali',
  'bogura',
];

export default function App() {
  const { lang, toggleLang, tr, num } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [authError, setAuthError] = useState<AuthErrorDetails | null>(null);

  const [activeDivision, setActiveDivision] = useState<DivisionId | 'all'>('all');
  const [activeHubTab, setActiveHubTab] = useState<HubTabId>('explore');
  const [backupVersion, setBackupVersion] = useState<number>(0);
  const [activeTheme, setActiveTheme] = useState<TravelTheme>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);
  const [modalDistrict, setModalDistrict] = useState<District | null>(null);
  const [liveWeatherKind, setLiveWeatherKind] = useState<WeatherVisualKind>('partly-cloudy');
  const [bookingTarget, setBookingTarget] = useState<{
    district: District;
    hotel: HotelOption;
  } | null>(null);

  const [origin, setOrigin] = useState<OriginPoint>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_ORIGIN_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as OriginPoint;
        if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
          return parsed;
        }
      }
    } catch {
      // Ignore invalid origin cache
    }
    return DEFAULT_ORIGIN_DHAKA;
  });
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'error'>('idle');
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string>('');
  const didHydrateUrlRef = useRef(false);

  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_BOOKMARKS_KEY);
      return raw ? new Set(JSON.parse(raw)) : new Set(['dhaka', 'coxs-bazar', 'sylhet']);
    } catch {
      return new Set(['dhaka', 'coxs-bazar', 'sylhet']);
    }
  });

  const [bookings, setBookings] = useState<HotelBookingRecord[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptRecord[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_QUIZ_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_VISITED_KEY);
      return raw ? new Set(JSON.parse(raw)) : new Set(['dhaka']);
    } catch {
      return new Set(['dhaka']);
    }
  });

  const [foodTastedIds, setFoodTastedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_FOOD_TASTED_KEY);
      return raw ? new Set(JSON.parse(raw)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  const [passportCloudReady, setPassportCloudReady] = useState<boolean>(false);
  const [passportCloudSynced, setPassportCloudSynced] = useState<boolean>(false);
  const [syncedPassportMeta, setSyncedPassportMeta] = useState<{
    holderName: string;
    holderFont: SyncedHolderFont;
  } | null>(null);
  const [passportMeta, setPassportMeta] = useState<{
    holderName: string;
    holderFont: SyncedHolderFont;
  }>({ holderName: '', holderFont: 'galada' });
  const [leaderboardRefreshSignal, setLeaderboardRefreshSignal] = useState<number>(0);

  const [tripDistrictIds, setTripDistrictIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_TRIP_KEY);
      return raw ? JSON.parse(raw) : ['sylhet', 'moulvibazar', 'sunamganj'];
    } catch {
      return ['sylhet', 'moulvibazar', 'sunamganj'];
    }
  });

  // Auth listener & Firestore hydration
  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        setPassportCloudReady(false);
        setPassportCloudSynced(false);
        setSyncedPassportMeta(null);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;

    async function loadCloudState(uid: string) {
      try {
        const [bm, bk, qa, cp] = await Promise.all([
          fetchUserBookmarks(uid),
          fetchUserBookings(uid),
          fetchUserQuizAttempts(uid),
          fetchUserPassport(uid).catch(() => null),
        ]);
        if (!active) return;
        if (bm.length > 0) {
          setBookmarkedIds(new Set(bm.map((item) => item.districtId)));
        }
        setBookings(bk);
        setQuizAttempts(qa);

        if (cp) {
          setVisitedIds((prev) => new Set([...prev, ...cp.visitedIds]));
          setFoodTastedIds((prev) => new Set([...prev, ...cp.foodTastedIds]));
          setSyncedPassportMeta({
            holderName: cp.holderName,
            holderFont: cp.holderFont,
          });
          setPassportCloudSynced(true);
        }
      } catch (err) {
        console.error('Failed loading user state:', err);
      } finally {
        if (active) setPassportCloudReady(true);
      }
    }

    loadCloudState(user.uid);
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Debounced cloud sync for passport stamps, tasted foods, and public leaderboard
  useEffect(() => {
    if (!user || !passportCloudReady) return;
    const timer = window.setTimeout(async () => {
      const effectiveName = (
        passportMeta.holderName.trim() ||
        user.displayName?.trim() ||
        'ভ্রমণকারী'
      ).slice(0, 60);
      try {
        await Promise.all([
          saveUserPassport(user.uid, {
            visitedIds: [...visitedIds],
            foodTastedIds: [...foodTastedIds],
            holderName: passportMeta.holderName,
            holderFont: passportMeta.holderFont,
          }),
          upsertLeaderboardEntry(user.uid, {
            displayName: effectiveName,
            visitedCount: visitedIds.size,
            rankTitleBn: getRankTitleForSync(visitedIds.size),
            badgesCount: countUnlockedBadges(visitedIds),
          }),
        ]);
        setPassportCloudSynced(true);
        setLeaderboardRefreshSignal((n) => n + 1);
      } catch {
        // Keep local progress gracefully if offline or email unverified
      }
    }, 950);

    return () => window.clearTimeout(timer);
  }, [user, passportCloudReady, visitedIds, foodTastedIds, passportMeta]);

  // Persist local guest fallback
  useEffect(() => {
    if (!user) {
      localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify([...bookmarkedIds]));
    }
  }, [bookmarkedIds, user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(bookings));
    }
  }, [bookings, user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem(LOCAL_QUIZ_KEY, JSON.stringify(quizAttempts));
    }
  }, [quizAttempts, user]);

  useEffect(() => {
    localStorage.setItem(LOCAL_VISITED_KEY, JSON.stringify([...visitedIds]));
  }, [visitedIds]);

  useEffect(() => {
    localStorage.setItem(LOCAL_FOOD_TASTED_KEY, JSON.stringify([...foodTastedIds]));
  }, [foodTastedIds]);

  useEffect(() => {
    localStorage.setItem(LOCAL_TRIP_KEY, JSON.stringify(tripDistrictIds));
  }, [tripDistrictIds]);

  useEffect(() => {
    localStorage.setItem(LOCAL_ORIGIN_KEY, JSON.stringify(origin));
  }, [origin]);

  // Parse deep-link query params (?district=..., ?trip=..., ?origin=...)
  useEffect(() => {
    if (didHydrateUrlRef.current) return;
    didHydrateUrlRef.current = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const originParam = params.get('origin');
      if (originParam) {
        const originMatch = ALL_DISTRICTS.find((d) => d.id === originParam);
        if (originMatch) {
          setOrigin({
            type: 'district',
            districtId: originMatch.id,
            labelBn: originMatch.nameBn,
            labelEn: originMatch.nameEn,
            lat: originMatch.lat,
            lng: originMatch.lng,
          });
        }
      }

      const districtParam = params.get('district');
      if (districtParam) {
        const target = ALL_DISTRICTS.find((d) => d.id === districtParam);
        if (target) {
          setSelectedDistrict(target);
          setModalDistrict(target);
        }
      }

      const tripParam = params.get('trip');
      if (tripParam) {
        const validIds = tripParam
          .split(',')
          .map((s) => s.trim())
          .filter((id) => ALL_DISTRICTS.some((d) => d.id === id));
        if (validIds.length > 0) {
          setTripDistrictIds(validIds);
          window.setTimeout(() => {
            document.getElementById('planner-section')?.scrollIntoView({ behavior: 'smooth' });
          }, 300);
        }
      }
    } catch {
      // Ignore malformed URL params
    }
  }, []);

  // Keep ?district= query parameter synced when modal opens/closes
  useEffect(() => {
    if (!didHydrateUrlRef.current) return;
    try {
      const url = new URL(window.location.href);
      if (modalDistrict) {
        url.searchParams.set('district', modalDistrict.id);
      } else {
        url.searchParams.delete('district');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API restrictions
    }
  }, [modalDistrict]);

  const filteredDistricts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_DISTRICTS.filter((d) => {
      const matchDiv = activeDivision === 'all' || d.division === activeDivision;
      const matchTheme =
        activeTheme === 'all' ||
        (activeTheme === 'hills' && d.elevationLevel === 3) ||
        (activeTheme === 'coast' &&
          (d.elevationLevel === 1 ||
            [
              'coxs-bazar',
              'chattogram',
              'patuakhali',
              'bhola',
              'barguna',
              'khulna',
              'bagerhat',
              'satkhira',
            ].includes(d.id))) ||
        (activeTheme === 'haor_river' &&
          ([
            'sylhet',
            'sunamganj',
            'kishoreganj',
            'netrokona',
            'barishal',
            'jhalokathi',
            'pirojpur',
            'chandpur',
            'munshiganj',
          ].includes(d.id) ||
            d.riversBn.length >= 2)) ||
        (activeTheme === 'heritage' &&
          (d.famousForBn.includes('ঐতিহ্য') ||
            d.famousForBn.includes('মসজিদ') ||
            d.famousForBn.includes('বিহার') ||
            d.famousForBn.includes('রাজবাড়ী') ||
            d.attractions.some(
              (a) =>
                a.categoryBn.includes('ঐতিহাসিক') ||
                a.categoryBn.includes('প্রত্নতত্ত্ব') ||
                a.categoryBn.includes('স্থাপত্য'),
            )));

      const matchQuery =
        !q ||
        d.nameBn.includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.divisionBn.includes(q) ||
        d.famousForBn.includes(q);
      return matchDiv && matchTheme && matchQuery;
    });
  }, [activeDivision, activeTheme, searchQuery]);

  const totalAttractions = useMemo(
    () => ALL_DISTRICTS.reduce((sum, d) => sum + d.attractions.length, 0),
    [],
  );

  const totalHotels = useMemo(
    () => ALL_DISTRICTS.reduce((sum, d) => sum + d.hotels.length, 0),
    [],
  );

  const handleToggleVisited = (district: District) => {
    setVisitedIds((prev) => {
      const next = new Set(prev);
      if (next.has(district.id)) next.delete(district.id);
      else next.add(district.id);
      return next;
    });
  };

  const handleToggleFoodTasted = (districtId: string) => {
    setFoodTastedIds((prev) => {
      const next = new Set(prev);
      if (next.has(districtId)) next.delete(districtId);
      else next.add(districtId);
      return next;
    });
  };

  const handleToggleTripDistrict = (districtId: string) => {
    setTripDistrictIds((prev) =>
      prev.includes(districtId)
        ? prev.filter((id) => id !== districtId)
        : [...prev, districtId],
    );
  };

  const switchHubTab = (tab: HubTabId, sectionId?: string) => {
    setActiveHubTab(tab);
    window.setTimeout(() => {
      if (sectionId) {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 60);
  };

  const handleDataRestored = () => {
    try {
      const readSet = (key: string, fallback: string[]) => {
        const raw = localStorage.getItem(key);
        return raw ? new Set<string>(JSON.parse(raw) as string[]) : new Set<string>(fallback);
      };
      setVisitedIds(readSet(LOCAL_VISITED_KEY, ['dhaka']));
      setFoodTastedIds(readSet(LOCAL_FOOD_TASTED_KEY, []));
      setBookmarkedIds(readSet(LOCAL_BOOKMARKS_KEY, ['dhaka', 'coxs-bazar', 'sylhet']));
      const bkRaw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
      if (bkRaw) setBookings(JSON.parse(bkRaw) as HotelBookingRecord[]);
      const qaRaw = localStorage.getItem(LOCAL_QUIZ_KEY);
      if (qaRaw) setQuizAttempts(JSON.parse(qaRaw) as QuizAttemptRecord[]);
      const tripRaw = localStorage.getItem(LOCAL_TRIP_KEY);
      if (tripRaw) setTripDistrictIds(JSON.parse(tripRaw) as string[]);
      const orgRaw = localStorage.getItem(LOCAL_ORIGIN_KEY);
      if (orgRaw) {
        const parsed = JSON.parse(orgRaw) as OriginPoint;
        if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
          setOrigin(parsed);
        }
      }
    } catch {
      // ignore invalid stored entries
    }
    setBackupVersion((v) => v + 1);
  };

  const handleSurpriseDistrict = () => {
    const candidates = SURPRISE_GEMS.filter((id) => id !== selectedDistrict?.id);
    const pickId = candidates[Math.floor(Math.random() * candidates.length)] ?? 'sylhet';
    const picked = ALL_DISTRICTS.find((d) => d.id === pickId) ?? ALL_DISTRICTS[0];
    setSelectedDistrict(picked);
    switchHubTab('explore', 'map-section');
  };

  const handleToggleBookmark = async (district: District) => {
    const currentlyBookmarked = bookmarkedIds.has(district.id);
    const next = new Set(bookmarkedIds);
    if (currentlyBookmarked) next.delete(district.id);
    else next.add(district.id);
    setBookmarkedIds(next);

    if (user) {
      try {
        if (currentlyBookmarked) {
          await removeBookmarkFromFirestore(user.uid, district.id);
        } else {
          await addBookmarkToFirestore(
            user.uid,
            district.id,
            district.nameBn,
            district.divisionBn,
          );
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleConfirmBooking = async (
    input: Omit<HotelBookingRecord, 'id' | 'userId' | 'status' | 'createdAt'>,
  ) => {
    if (user) {
      const id = await createBookingInFirestore(user.uid, input);
      setBookings((prev) => [
        {
          id,
          userId: user.uid,
          status: 'confirmed',
          createdAt: new Date().toISOString(),
          ...input,
        },
        ...prev,
      ]);
    } else {
      const localRecord: HotelBookingRecord = {
        id: `local_bk_${Date.now()}`,
        userId: 'guest',
        status: 'confirmed',
        createdAt: new Date().toISOString(),
        ...input,
      };
      setBookings((prev) => [localRecord, ...prev]);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (user) {
      await cancelBookingInFirestore(user.uid, bookingId);
    }
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b)),
    );
  };

  const handleSaveQuizAttempt = async (
    input: Omit<QuizAttemptRecord, 'id' | 'userId' | 'createdAt'>,
  ) => {
    if (user) {
      const id = await saveQuizAttemptInFirestore(user.uid, input);
      setQuizAttempts((prev) => [
        {
          id,
          userId: user.uid,
          createdAt: new Date().toISOString(),
          ...input,
        },
        ...prev,
      ]);
    } else {
      const localAttempt: QuizAttemptRecord = {
        id: `local_qa_${Date.now()}`,
        userId: 'guest',
        createdAt: new Date().toISOString(),
        ...input,
      };
      setQuizAttempts((prev) => [localAttempt, ...prev]);
    }
  };

  const handleSelectOriginDistrict = (districtId: string) => {
    const found = ALL_DISTRICTS.find((d) => d.id === districtId);
    if (!found) return;
    setGpsStatus('idle');
    setGpsErrorMsg('');
    setOrigin({
      type: 'district',
      districtId: found.id,
      labelBn: found.nameBn,
      labelEn: found.nameEn,
      lat: found.lat,
      lng: found.lng,
    });
  };

  const handleUseGpsOrigin = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsErrorMsg(
        tr('আপনার ব্রাউজারে GPS সুবিধা পাওয়া যায়নি', 'GPS geolocation is not supported here'),
      );
      return;
    }
    setGpsStatus('locating');
    setGpsErrorMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const nearest = findNearestDistrict(latitude, longitude, ALL_DISTRICTS);
        setOrigin({
          type: 'gps',
          districtId: nearest?.id,
          labelBn: nearest ? `আপনার GPS (${nearest.nameBn})` : 'আপনার GPS অবস্থান',
          labelEn: nearest ? `Your GPS (${nearest.nameEn})` : 'Your GPS Location',
          lat: latitude,
          lng: longitude,
        });
        setGpsStatus('idle');
      },
      () => {
        setGpsStatus('error');
        setGpsErrorMsg(
          tr(
            'লোকেশন অনুমতি পাওয়া যায়নি — তালিকা থেকে জেলা বাছাই করুন',
            'Location permission denied — select a district instead',
          ),
        );
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const handleGoogleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const details = getAuthErrorDetails(err);
      console.error('Google Sign-In failed:', details.code, err);
      setAuthError(details);
    } finally {
      setIsSigningIn(false);
    }
  };

  const jumpToDivision = (divId: DivisionId) => {
    setActiveDivision(divId);
    setSelectedDistrict(null);
    switchHubTab('explore', 'districts-section');
  };

  const hubTabItems: Array<{ id: HubTabId; bn: string; en: string }> = [
    { id: 'explore', bn: 'মানচিত্র ও জেলা', en: 'Map & Districts' },
    { id: 'passport', bn: `পাসপোর্ট ও স্মৃতি (${num(visitedIds.size)})`, en: `Passport (${visitedIds.size})` },
    { id: 'planner', bn: 'প্ল্যানার ও খরচ', en: 'Planner & Costs' },
    { id: 'culture', bn: 'উৎসব ও কুইজ', en: 'Culture & Quiz' },
  ];

  return (
    <div className="min-h-screen bg-topographic-canvas text-[#ECF5F1] flex flex-col pb-16 md:pb-0">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#050F0B]/95 border-b border-emerald-400/15 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.85)]">
        <div className="max-w-[1320px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => switchHubTab('explore', 'map-section')}
            className="font-display text-xl font-bold tracking-tight text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {tr('বাংলাদেশ ৬৪', 'Bangladesh 64')}
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#9CB3AA]">
            {hubTabItems.map((tab) => {
              const isActive = activeHubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchHubTab(tab.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-amber-400 text-[#ECF5F1] font-semibold'
                      : 'border-transparent hover:border-emerald-400/50 hover:text-[#ECF5F1]'
                  }`}
                >
                  {lang === 'bn' ? tab.bn : tab.en}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => signOutUser()}
                className="px-4 py-2 rounded-xl btn-3d-surface text-[#ECF5F1] text-xs font-medium inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="truncate max-w-[110px]">
                  {user.displayName || tr('ভ্রমণকারী', 'Traveler')}
                </span>
                <LogOut className="w-3.5 h-3.5 text-[#9CB3AA]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-70"
              >
                {isSigningIn ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span>
                  {isSigningIn
                    ? tr('লগইন হচ্ছে...', 'Signing in...')
                    : tr('গুগল লগইন', 'Google Sign In')}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 md:px-8 py-6 md:py-9 space-y-12">
        {/* Clean 4-Hub Segmented Bar */}
        <div className="well-3d rounded-2xl p-1.5 flex items-center gap-1.5 overflow-x-auto">
          {hubTabItems.map((tab) => {
            const isActive = activeHubTab === tab.id;
            return (
              <button
                key={`hub_${tab.id}`}
                type="button"
                onClick={() => switchHubTab(tab.id)}
                className={`flex-1 min-w-[125px] px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'btn-3d-emerald text-white'
                    : 'text-[#9CB3AA] hover:text-[#ECF5F1] hover:bg-white/5'
                }`}
              >
                {lang === 'bn' ? tab.bn : tab.en}
              </button>
            );
          })}
        </div>

        {/* HUB 1: Explore (3D Map + Live Weather + 64 Districts + District Compare) */}
        <div className={activeHubTab === 'explore' ? 'space-y-16' : 'hidden'}>
        {/* Hero + KPI Index Strip + 3D Interactive Bangladesh Map */}
        <section id="map-section" className="scroll-mt-20 space-y-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-medium text-emerald-400 tracking-wide">
                  {tr(
                    '৮ বিভাগ · ৬৪ জেলা · ইতিহাস, মানচিত্র, খাবার, যাতায়াত ও রিসোর্ট বুকিং',
                    '8 Divisions · 64 Districts · Heritage, 3D Map, Food, Transit & Resorts',
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleLang}
                    className="px-3 py-1.5 rounded-xl btn-3d-surface text-xs font-semibold text-[#ECF5F1] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    title={tr('Switch to English', 'বাংলায় দেখুন')}
                  >
                    <Languages className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{lang === 'bn' ? 'বাংলা | EN' : 'EN | বাংলা'}</span>
                  </button>
                  <PWAInstallButton lang={lang} />
                </div>
              </div>

              <h1
                className="text-3xl md:text-5xl font-bold leading-[1.18] mt-2.5 text-[#ECF5F1]"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'bn' ? (
                  <>
                    এক্সপ্লোর করুন{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-300">
                      বাংলাদেশের ৬৪ জেলার
                    </span>{' '}
                    ঐতিহ্য ও প্রকৃতি
                  </>
                ) : (
                  <>
                    Explore Heritage &amp; Nature Across{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-300">
                      64 Districts of Bangladesh
                    </span>
                  </>
                )}
              </h1>
              <p className="text-sm md:text-base text-[#9CB3AA] mt-3.5 max-w-2xl leading-relaxed">
                {tr(
                  'প্রতিটি জেলার ইতিহাস, ডিজিটাল মানচিত্র, দর্শনীয় স্থানে যাওয়ার সহজ পথ ও যাতায়াত ভাড়া, ঐতিহ্যবাহী স্থানীয় খাবার, হোটেল-রিসোর্ট বুকিং এবং জেলাভিত্তিক কুইজ এখন এক ডার্ক ৩ডি প্ল্যাটফর্মে।',
                  'District history, interactive 3D topography, routes and fares from your city, authentic regional food, local hotel bookings, traveler reviews, and quizzes in one bilingual platform.',
                )}
              </p>

              {/* Quick Search & Action Bar */}
              <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#9CB3AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={tr(
                      'যেকোনো জেলা খুঁজুন (যেমন: সিলেট, সাজেক, বগুড়া, কুয়াকাটা)...',
                      'Search any district (e.g., Sylhet, Cox’s Bazar, Bogura, Bandarban)...',
                    )}
                    className="w-full pl-10 pr-9 py-3 rounded-xl well-3d text-sm text-[#ECF5F1] placeholder:text-[#9CB3AA]/60 focus:outline-none focus:border-emerald-400"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={tr('অনুসন্ধান মুছুন', 'Clear search')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#9CB3AA] hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleSurpriseDistrict}
                  className="px-4 py-3 rounded-xl btn-3d-surface text-emerald-300 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>{tr('সারপ্রাইজ জেলা', 'Surprise District')}</span>
                </button>
                <a
                  href="#districts-section"
                  className="px-5 py-3 rounded-xl btn-3d-emerald text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Compass className="w-4 h-4" />
                  <span>{tr('৬৪ জেলা দেখুন', 'Browse 64')}</span>
                </a>
              </div>

              {searchQuery.trim() && (
                <div className="mt-2.5 text-xs text-[#9CB3AA] flex items-center justify-between">
                  <span>
                    {tr('অনুসন্ধানে পাওয়া গেছে', 'Found')}{' '}
                    <strong className="font-mono-num text-emerald-300">
                      {num(filteredDistricts.length)}
                    </strong>{' '}
                    {tr('টি জেলা', 'districts')}
                  </span>
                  <a
                    href="#districts-section"
                    className="text-emerald-400 hover:underline font-medium"
                  >
                    {tr('ফলাফল দেখুন ↓', 'Jump to results ↓')}
                  </a>
                </div>
              )}
            </div>

            {/* Hero 3D Interactive 64-District Photo Slider */}
            <Tilt3DCard maxTiltDeg={6} className="lg:col-span-5 min-h-[280px] lg:min-h-[320px]">
              <HeroDistrictSlider
                districts={ALL_DISTRICTS}
                onSelectDistrict={(d) => setSelectedDistrict(d)}
                onOpenDistrictModal={(d) => setModalDistrict(d)}
              />
            </Tilt3DCard>
          </div>

          {/* Full-Width 4-Column Curatorial Atlas Index Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-emerald-400/15 bg-[#071510]/65 rounded-xl overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-emerald-400/15">
            <div className="px-5 py-4">
              <div className="text-[11px] text-[#9CB3AA]">
                {tr('প্রশাসনিক পরিসর', 'Administrative Coverage')}
              </div>
              <div className="text-lg md:text-xl font-bold font-mono-num text-[#ECF5F1] mt-0.5">
                {num(64)} {tr('জেলা', 'Districts')}{' '}
                <span className="text-xs font-normal text-emerald-400">
                  · {num(8)} {tr('বিভাগ', 'Divisions')}
                </span>
              </div>
            </div>
            <div className="px-5 py-4">
              <div className="text-[11px] text-[#9CB3AA]">
                {tr('ভ্রমণ ও ঐতিহ্য গাইড', 'Heritage & Landmarks')}
              </div>
              <div className="text-lg md:text-xl font-bold font-mono-num text-[#ECF5F1] mt-0.5">
                {num(totalAttractions)}+{' '}
                <span className="text-xs font-normal text-emerald-400">
                  {tr('দর্শনীয় স্থান', 'Attractions')}
                </span>
              </div>
            </div>
            <div className="px-5 py-4">
              <div className="text-[11px] text-[#9CB3AA]">
                {tr('স্থানীয় আবাসন নেটওয়ার্ক', 'Hospitality Network')}
              </div>
              <div className="text-lg md:text-xl font-bold font-mono-num text-[#ECF5F1] mt-0.5">
                {num(totalHotels)}{' '}
                <span className="text-xs font-normal text-amber-300">
                  {tr('আসল হোটেল-রিসোর্ট', 'Verified Stays')}
                </span>
              </div>
            </div>
            <div className="px-5 py-4">
              <div className="text-[11px] text-[#9CB3AA]">
                {tr('ভ্রমণ পাসপোর্ট সংগ্রহ', 'Travel Passport')}
              </div>
              <div className="text-lg md:text-xl font-bold font-mono-num text-[#ECF5F1] mt-0.5">
                {num(visitedIds.size)} / {num(64)}{' '}
                <span className="text-xs font-normal text-emerald-400">
                  {tr('ভ্রমণ সম্পন্ন', 'Visited')}
                </span>
              </div>
            </div>
          </div>

          {/* Six-Season Bengal Theme Accent Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SeasonSwitcher />
            <span className="text-[11px] text-[#9CB3AA]">
              {tr(
                'লাইভ বাংলাদেশ সময় ও আবহাওয়া অনুযায়ী ৩ডি মানচিত্রের আলো ও আবহ স্বয়ংক্রিয়ভাবে পরিবর্তিত হয়',
                '3D map lighting and weather particles automatically mirror real-time Bangladesh conditions',
              )}
            </span>
          </div>

          {/* 3D Interactive Bangladesh Map Viewport */}
          <BangladeshMap3D
            districts={ALL_DISTRICTS}
            selectedDistrict={selectedDistrict}
            activeDivision={activeDivision}
            bookmarkedIds={bookmarkedIds}
            visitedIds={visitedIds}
            liveWeatherKind={liveWeatherKind}
            onSelectDistrict={(d) => setSelectedDistrict(d)}
            onOpenDistrictModal={(d) => setModalDistrict(d)}
          />

          {/* Seasonal Travel Recommendation & Live Weather Observatory */}
          <SeasonalWeatherWidget
            district={selectedDistrict ?? ALL_DISTRICTS[0]}
            compact
            onOpenFullGuide={(d) => setModalDistrict(d)}
            onLiveWeatherChange={setLiveWeatherKind}
          />
        </section>

        <HeritageDivider label={tr('৬৪ জেলার ডিরেক্টরি', '64 Districts Directory')} />

        {/* Full 64 Districts Directory */}
        <section id="districts-section" className="scroll-mt-24 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
            <div>
              <div className="text-xs text-emerald-400 font-medium">
                {tr('প্রশাসনিক ও ভৌগোলিক ডিরেক্টরি', 'Administrative & Geographic Directory')}
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-[#ECF5F1] mt-1">
                {tr('বাংলাদেশের ৬৪ জেলার পূর্ণাঙ্গ তালিকা', 'All 64 Districts of Bangladesh')}
              </h2>
              <p className="text-sm text-[#9CB3AA] mt-1">
                {tr(
                  'বিভাগ, ভৌগোলিক বৈচিত্র্য ও আপনার যাত্রা শুরুর জেলা অনুযায়ী ফিল্টার ও দূরত্ব দেখুন',
                  'Filter by division or terrain and view live distance & transit from your chosen starting point',
                )}
              </p>
            </div>
            <div className="text-xs text-[#9CB3AA] font-mono-num">
              {tr('প্রদর্শিত হচ্ছে', 'Showing')}{' '}
              <span className="text-[#ECF5F1] font-semibold">
                {num(filteredDistricts.length)}
              </span>{' '}
              / {num(64)} {tr('টি জেলা', 'districts')}
            </div>
          </div>

          {/* Dynamic Starting Origin & GPS Distance Bar */}
          <div className="surface-3d rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                <Navigation className="w-3.5 h-3.5" />
                {tr('যাত্রা শুরুর অবস্থান:', 'Starting Origin:')}
              </span>
              <select
                aria-label={tr('যাত্রা শুরুর জেলা', 'Starting District')}
                value={origin.districtId || 'dhaka'}
                onChange={(e) => handleSelectOriginDistrict(e.target.value)}
                className="px-3 py-1.5 rounded-xl well-3d text-xs text-[#ECF5F1] bg-[#06110D] focus:outline-none focus:border-emerald-400 cursor-pointer"
              >
                {ALL_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id} className="bg-[#06110D] text-[#ECF5F1]">
                    {lang === 'bn' ? `${d.nameBn} (${d.divisionBn})` : `${d.nameEn} (${d.divisionBn})`}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleUseGpsOrigin}
                disabled={gpsStatus === 'locating'}
                className="px-3 py-1.5 rounded-xl btn-3d-surface text-xs font-medium text-sky-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>
                  {gpsStatus === 'locating'
                    ? tr('অবস্থান নির্ণয় হচ্ছে...', 'Locating GPS...')
                    : tr('আমার GPS ব্যবহার করুন', 'Use My GPS')}
                </span>
              </button>
            </div>
            <div className="text-xs text-[#9CB3AA]">
              {gpsErrorMsg ? (
                <span className="text-amber-300">{gpsErrorMsg}</span>
              ) : (
                <span>
                  {tr('দূরত্ব ও ভাড়া হিসেব হচ্ছে:', 'Calculating routes from:')}{' '}
                  <strong className="text-[#ECF5F1]">
                    {lang === 'bn' ? origin.labelBn : origin.labelEn}
                  </strong>
                </span>
              )}
            </div>
          </div>

          {/* Architectural Segmented Division & Theme Controls */}
          <div className="space-y-3">
            <div className="well-3d rounded-2xl p-1.5 flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => {
                  setActiveDivision('all');
                  setSelectedDistrict(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeDivision === 'all'
                    ? 'btn-3d-emerald text-white'
                    : 'text-[#9CB3AA] hover:text-[#ECF5F1] hover:bg-white/5'
                }`}
              >
                {tr('সব বিভাগ', 'All Divisions')} ({num(ALL_DISTRICTS.length)})
              </button>
              {DIVISIONS.map((div) => {
                const count = ALL_DISTRICTS.filter((d) => d.division === div.id).length;
                return (
                  <button
                    key={div.id}
                    type="button"
                    onClick={() => {
                      setActiveDivision(div.id);
                      setSelectedDistrict(null);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      activeDivision === div.id
                        ? 'btn-3d-emerald text-white'
                        : 'text-[#9CB3AA] hover:text-[#ECF5F1] hover:bg-white/5'
                    }`}
                  >
                    {lang === 'bn' ? div.nameBn : div.nameEn} ({num(count)})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="well-3d rounded-xl p-1 flex items-center gap-1 overflow-x-auto">
                {(
                  [
                    { id: 'all', bn: 'সব বৈচিত্র্য', en: 'All Terrains' },
                    { id: 'hills', bn: 'পাহাড় ও ঝরনা', en: 'Hills & Falls' },
                    { id: 'coast', bn: 'সমুদ্র ও উপকূল', en: 'Coast & Sea' },
                    { id: 'haor_river', bn: 'হাওর ও নদী', en: 'Haor & Rivers' },
                    { id: 'heritage', bn: 'ঐতিহ্য ও প্রত্নতত্ত্ব', en: 'Heritage' },
                  ] as const
                ).map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setActiveTheme(theme.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      activeTheme === theme.id
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'text-[#9CB3AA] hover:text-[#ECF5F1]'
                    }`}
                  >
                    {lang === 'bn' ? theme.bn : theme.en}
                  </button>
                ))}
              </div>
              {activeDivision !== 'all' && (
                <div className="text-xs text-[#9CB3AA]">
                  <span className="font-semibold text-emerald-400">
                    {lang === 'bn'
                      ? `${DIVISION_MAP[activeDivision].nameBn} বিভাগ:`
                      : `${DIVISION_MAP[activeDivision].nameEn} Division:`}
                  </span>{' '}
                  {DIVISION_MAP[activeDivision].summaryBn}
                </div>
              )}
            </div>
          </div>

          {/* 3D 64-District Cards Grid */}
          {filteredDistricts.length === 0 ? (
            <div className="surface-3d rounded-2xl p-12 text-center space-y-3">
              <Compass className="w-8 h-8 text-emerald-400/50 mx-auto" />
              <p className="text-base font-medium text-[#ECF5F1]">
                {tr('কোনো জেলা খুঁজে পাওয়া যায়নি', 'No matching districts found')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveDivision('all');
                  setActiveTheme('all');
                }}
                className="px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-medium cursor-pointer"
              >
                {tr('সব জেলা দেখান', 'Reset Filters')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 perspective-stage">
              {filteredDistricts.map((district) => {
                const isBookmarked = bookmarkedIds.has(district.id);
                const isVisited = visitedIds.has(district.id);
                const isInTrip = tripDistrictIds.includes(district.id);
                const divMeta = DIVISION_MAP[district.division];
                const routeEst = computeRouteEstimate(origin, district);
                return (
                  <motion.div
                    layout
                    key={district.id}
                    className={`card-3d rounded-2xl overflow-hidden flex flex-col justify-between ${
                      selectedDistrict?.id === district.id
                        ? 'ring-2 ring-emerald-400/75'
                        : ''
                    }`}
                  >
                    {/* District-Specific Real Photograph Header (Clean corner action buttons only) */}
                    <div className="relative group">
                      <DistrictVisual district={district} heightClass="h-44" />
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                        <button
                          type="button"
                          onClick={() => handleToggleVisited(district)}
                          title={tr('ভ্রমণ করেছি স্ট্যাম্প', 'Mark visited')}
                          aria-label={`${district.nameBn} ভ্রমণ স্ট্যাম্প`}
                          className={`w-8 h-8 rounded-lg border transition-colors cursor-pointer flex items-center justify-center ${
                            isVisited
                              ? 'bg-emerald-500 border-emerald-300 text-black'
                              : 'bg-[#050E0B]/80 border-white/15 hover:bg-black/95 text-white/90'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(district)}
                          aria-label={`${district.nameBn} বুকমার্ক`}
                          className="w-8 h-8 rounded-lg bg-[#050E0B]/80 border border-white/15 hover:bg-black/95 transition-colors cursor-pointer flex items-center justify-center"
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${
                              isBookmarked ? 'fill-amber-400 text-amber-400' : 'text-white'
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Clean Unboxed Metadata Row */}
                        <div className="flex items-center justify-between gap-2 text-xs text-[#9CB3AA]">
                          <div className="flex items-center gap-1.5 min-w-0 truncate">
                            <span style={{ color: divMeta.color }} className="font-semibold brightness-125">
                              {lang === 'bn' ? district.divisionBn : divMeta.nameEn}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {district.elevationLevel === 3
                                ? tr('পাহাড়ি অঞ্চল', 'Hills')
                                : district.elevationLevel === 1
                                  ? tr('উপকূলীয় ব-দ্বীপ', 'Coastal')
                                  : tr('সমভূমি', 'Plains')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">
                              {num(routeEst.distanceKm)} {tr('কিমি', 'km')}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleTripDistrict(district.id)}
                            className={`inline-flex items-center gap-1 font-medium cursor-pointer transition-colors shrink-0 ${
                              isInTrip ? 'text-emerald-400' : 'text-[#9CB3AA] hover:text-emerald-300'
                            }`}
                          >
                            <Route className="w-3 h-3" />
                            <span>
                              {isInTrip
                                ? tr('ট্রিপে আছে', 'In Trip')
                                : tr('+ ট্রিপে যোগ', '+ Add Trip')}
                            </span>
                          </button>
                        </div>

                        <h3 className="text-xl font-bold mt-1.5 text-[#ECF5F1]">
                          {lang === 'bn' ? district.nameBn : district.nameEn}{' '}
                          <span className="text-xs font-normal text-[#9CB3AA]">
                            ({lang === 'bn' ? district.nameEn : district.nameBn})
                          </span>
                        </h3>
                        <p className="text-sm text-[#9CB3AA] mt-1 line-clamp-2 leading-relaxed">
                          {district.taglineBn}
                        </p>

                        <div className="mt-4 pt-3.5 border-t border-emerald-400/12 space-y-1.5 text-xs text-[#9CB3AA]">
                          <div className="flex items-start gap-2">
                            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span className="line-clamp-1">
                              {district.attractions.map((a) => a.nameBn).join(', ')}
                            </span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Utensils className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                            <span className="line-clamp-1">
                              {district.foods[0]?.nameBn}
                            </span>
                          </div>
                          <div className="flex items-start gap-2">
                            <Bus className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                            <span className="line-clamp-1">
                              {lang === 'bn' ? routeEst.durationBn : routeEst.durationEn}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-emerald-400/12 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDistrict(district);
                            document
                              .getElementById('map-section')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="px-3.5 py-2 rounded-xl btn-3d-surface text-xs font-medium text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {tr('৩ডি পিন দেখুন', 'Locate on 3D Map')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setModalDistrict(district)}
                          className="px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>{tr('বিস্তারিত ও বুকিং', 'Explore & Book')}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        <HeritageDivider label={tr('জেলা তুলনা টুল', 'District Comparison')} />

        <DistrictCompareSection
          districts={ALL_DISTRICTS}
          origin={origin}
          tripDistrictIds={tripDistrictIds}
          onToggleTripDistrict={handleToggleTripDistrict}
          onInspectDistrict={(d) => {
            setSelectedDistrict(d);
            setModalDistrict(d);
          }}
        />
        </div>

        {/* HUB 2: Passport & Memories (Passport + Badges + Leaderboard + Scrapbook + Timeline + Food + Backup) */}
        {activeHubTab === 'passport' && (
          <div className="space-y-16">
            <TravelPassportSection
              key={`passport_${backupVersion}`}
              districts={ALL_DISTRICTS}
              visitedIds={visitedIds}
              onToggleVisited={handleToggleVisited}
              onSelectDistrict={(d) => {
                setSelectedDistrict(d);
                setModalDistrict(d);
              }}
              authUser={
                user
                  ? { uid: user.uid, displayName: user.displayName, photoURL: user.photoURL }
                  : null
              }
              cloudSynced={passportCloudSynced}
              syncedMeta={syncedPassportMeta}
              leaderboardRefreshSignal={leaderboardRefreshSignal}
              onMetaChange={setPassportMeta}
              onSignIn={handleGoogleSignIn}
            />

            <HeritageDivider label={tr('স্ক্র্যাপবুক ও পোস্টকার্ড', 'Scrapbook & Postcards')} />

            <TravelScrapbookSection
              key={`scrapbook_${backupVersion}`}
              districts={ALL_DISTRICTS}
              visitedIds={visitedIds}
              holderName={passportMeta.holderName || user?.displayName || undefined}
            />

            <HeritageDivider label={tr('ভ্রমণ টাইমলাইন', 'Travel Timeline')} />

            <TravelTimelineSection
              key={`timeline_${backupVersion}`}
              districts={ALL_DISTRICTS}
              visitedIds={visitedIds}
              onSelectDistrict={(d) => {
                setSelectedDistrict(d);
                setModalDistrict(d);
              }}
            />

            <HeritageDivider label={tr('ফুড পাসপোর্ট', 'Food Passport')} />

            <FoodPassportSection
              districts={ALL_DISTRICTS}
              foodTastedIds={foodTastedIds}
              onToggleFoodTasted={handleToggleFoodTasted}
              onSelectDistrict={(d) => {
                setSelectedDistrict(d);
                setModalDistrict(d);
              }}
            />

            <HeritageDivider label={tr('ব্যাকআপ ও সুরক্ষা', 'Backup & Restore')} />

            <DataBackupCard onRestored={handleDataRestored} />
          </div>
        )}

        {/* HUB 3: Planner & Costs (Trip Planner + Splitter + Who-Owes-Whom + Packing + Permits + Bookings) */}
        {activeHubTab === 'planner' && (
          <div className="space-y-16">
            <TripPlannerSection
              districts={ALL_DISTRICTS}
              origin={origin}
              tripDistrictIds={tripDistrictIds}
              onToggleTripDistrict={handleToggleTripDistrict}
              onSetTripDistricts={setTripDistrictIds}
              onBookHotel={(district, hotel) => setBookingTarget({ district, hotel })}
              onInspectDistrict={(d) => {
                setSelectedDistrict(d);
                setModalDistrict(d);
              }}
            />

            <ExpenseSettlementTracker key={`expenses_${backupVersion}`} />

            <SmartPackingChecklist
              key={`packing_${backupVersion}`}
              district={selectedDistrict ?? ALL_DISTRICTS[0]}
              liveWeatherKind={liveWeatherKind}
            />

            <HeritageDivider label={tr('পারমিট ও জরুরি কার্ড', 'Permits & Safety')} />

            <PermitEmergencyCardSection
              districts={ALL_DISTRICTS}
              onSelectDistrict={(d) => {
                setSelectedDistrict(d);
                setModalDistrict(d);
              }}
            />

            <HeritageDivider label={tr('বুকমার্ক ও আবাসন', 'Bookmarks & Stays')} />

            <BookingsAndBookmarksView
              districts={ALL_DISTRICTS}
              bookmarkedIds={bookmarkedIds}
              bookings={bookings}
              quizAttempts={quizAttempts}
              isSignedIn={Boolean(user)}
              onSelectDistrict={(d) => {
                setSelectedDistrict(d);
                setModalDistrict(d);
              }}
              onToggleBookmark={handleToggleBookmark}
              onOpenBookingModal={(district, hotel) => setBookingTarget({ district, hotel })}
              onCancelBooking={handleCancelBooking}
              onSignIn={handleGoogleSignIn}
            />
          </div>
        )}

        {/* HUB 4: Culture & Quiz (Editorial Gallery + Monthly Calendar + Festivals + Quiz Arena) */}
        {activeHubTab === 'culture' && (
          <div className="space-y-16">
            <EditorialGalleryAndFood
              onSelectDistrict={(d) => {
                setSelectedDistrict(d);
                setModalDistrict(d);
              }}
            />

            <HeritageDivider label={tr('মাসভিত্তিক ভ্রমণ ক্যালেন্ডার', 'Monthly Calendar')} />

            <MonthlyTravelCalendar
              districts={ALL_DISTRICTS}
              onSelectDistrict={(d) => {
                setSelectedDistrict(d);
                setModalDistrict(d);
              }}
            />

            <HeritageDivider label={tr('উৎসব ও মেলা নির্দেশিকা', 'Festivals & Fairs')} />

            <FestivalGuideSection
              districts={ALL_DISTRICTS}
              onSelectDistrict={(d) => {
                setSelectedDistrict(d);
                setModalDistrict(d);
              }}
            />

            <HeritageDivider label={tr('জ্ঞান ও ঐতিহ্য কুইজ', 'Heritage Quiz')} />

            <section id="quiz-section" className="scroll-mt-24">
              <QuizCenter
                districts={ALL_DISTRICTS}
                onSaveAttempt={handleSaveQuizAttempt}
              />
            </section>
          </div>
        )}
      </main>

      {/* Architectural Dark 3D Footer & Emergency Helpline Strip */}
      <footer className="border-t border-emerald-400/15 bg-[#050F0B] mt-16">
        <div className="max-w-[1320px] mx-auto px-4 md:px-8 py-8 space-y-6">
          {/* National Emergency Tourist Helplines */}
          <div className="well-3d rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
              <PhoneCall className="w-4 h-4 text-rose-400" />
              <span>{tr('জরুরি ভ্রমণ হেল্পলাইন (২৪/৭):', '24/7 Emergency Travel Helplines:')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {NATIONAL_HELPLINES.map((item) => (
                <a
                  key={item.id}
                  href={item.telHref}
                  className="px-3 py-1.5 rounded-xl btn-3d-surface text-[#ECF5F1] hover:text-emerald-300 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span className="text-[#9CB3AA]">
                    {lang === 'bn' ? item.titleBn.split(' ')[0] : item.titleEn.split(' ')[0]}:
                  </span>
                  <span className="font-bold font-mono-num text-emerald-300">
                    {lang === 'bn' ? item.numberDisplayBn : item.telHref.replace('tel:', '')}
                  </span>
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-emerald-400/12">
            <div>
              <div className="font-display text-lg font-bold text-emerald-400">
                {tr('বাংলাদেশ ৬৪', 'Bangladesh 64')}
              </div>
              <p className="text-xs text-[#9CB3AA] mt-1">
                {tr(
                  'বাংলাদেশের ৬৪ জেলার ৩ডি মানচিত্র, ইতিহাস, স্থানীয় খাবার, আবহাওয়া ও রিসোর্ট বুকিং প্ল্যাটফর্ম।',
                  '3D atlas, history, local cuisine, live weather, and verified hotel bookings across all 64 districts.',
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs text-[#9CB3AA]">
              <button type="button" onClick={() => switchHubTab('explore', 'map-section')} className="hover:text-emerald-300 transition-colors cursor-pointer">
                {tr('৩ডি মানচিত্র', '3D Map')}
              </button>
              <button type="button" onClick={() => switchHubTab('explore', 'districts-section')} className="hover:text-emerald-300 transition-colors cursor-pointer">
                {tr('৬৪ জেলা', '64 Districts')}
              </button>
              <button type="button" onClick={() => switchHubTab('passport', 'passport-section')} className="hover:text-emerald-300 transition-colors cursor-pointer">
                {tr('ভ্রমণ পাসপোর্ট', 'Passport')}
              </button>
              <button type="button" onClick={() => switchHubTab('planner', 'planner-section')} className="hover:text-emerald-300 transition-colors cursor-pointer">
                {tr('ট্রিপ প্ল্যানার', 'Trip Planner')}
              </button>
              <button type="button" onClick={() => switchHubTab('planner', 'booking-section')} className="hover:text-emerald-300 transition-colors cursor-pointer">
                {tr('হোটেল বুকিং', 'Hotel Bookings')}
              </button>
              <button type="button" onClick={() => switchHubTab('culture', 'quiz-section')} className="hover:text-emerald-300 transition-colors cursor-pointer">
                {tr('কুইজ', 'Quiz')}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#9CB3AA]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="text-[#ECF5F1] font-medium">
                {tr('বিভাগ অনুযায়ী দ্রুত দেখুন:', 'Quick Jump by Division:')}
              </span>
              {DIVISIONS.map((div) => (
                <button
                  key={div.id}
                  type="button"
                  onClick={() => jumpToDivision(div.id)}
                  className="hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  {lang === 'bn' ? div.nameBn : div.nameEn}
                </button>
              ))}
            </div>
            <div>
              © {num(2026)} {tr('বাংলাদেশ ৬৪ · সর্বস্বত্ব সংরক্ষিত', 'Bangladesh 64 · All rights reserved')}
            </div>
          </div>
        </div>
      </footer>

      {/* District Explorer Modal */}
      <AnimatePresence>
        {modalDistrict && (
          <DistrictModal
            district={modalDistrict}
            origin={origin}
            user={user}
            isBookmarked={bookmarkedIds.has(modalDistrict.id)}
            isVisited={visitedIds.has(modalDistrict.id)}
            isInTrip={tripDistrictIds.includes(modalDistrict.id)}
            onToggleBookmark={handleToggleBookmark}
            onToggleVisited={handleToggleVisited}
            onToggleTripDistrict={handleToggleTripDistrict}
            onSignIn={handleGoogleSignIn}
            onClose={() => setModalDistrict(null)}
            onBookHotel={(district, hotel) => setBookingTarget({ district, hotel })}
            onSaveQuizAttempt={handleSaveQuizAttempt}
          />
        )}
      </AnimatePresence>

      {/* Hotel & Resort Booking Modal */}
      <AnimatePresence>
        {bookingTarget && (
          <BookingModal
            district={bookingTarget.district}
            hotel={bookingTarget.hotel}
            userDisplayName={user?.displayName}
            onClose={() => setBookingTarget(null)}
            onConfirmBooking={handleConfirmBooking}
          />
        )}
      </AnimatePresence>

      {/* Actionable Google Sign-In Error Notice (renders above modals) */}
      <AnimatePresence>
        {authError && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="alert"
            className="fixed bottom-5 right-5 z-[60] max-w-md w-[calc(100vw-2.5rem)] rounded-2xl bg-[#1A0D0E]/95 border border-rose-400/45 shadow-2xl p-4 text-[#ECF5F1] space-y-2.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <div className="font-semibold text-rose-200">
                    {tr('গুগল লগইন সমস্যা', 'Google Sign-In Issue')}
                  </div>
                  <p className="text-[#E6D5D6] mt-0.5">
                    {lang === 'bn' ? authError.messageBn : authError.messageEn}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                aria-label={tr('বন্ধ করুন', 'Dismiss')}
                className="p-1 rounded-lg text-rose-200/80 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 pl-6">
              <span className="text-[11px] font-mono-num text-rose-300/80">
                {authError.code}
              </span>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="px-3 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/30 text-xs font-medium text-rose-100 cursor-pointer"
              >
                {tr('আবার চেষ্টা করুন', 'Try Again')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SectionScrollRail activeTab={activeHubTab} />
      <AmbientSoundControl />
      <OfflineIndicator lang={lang} />
      <MobileBottomNav
        activeTab={activeHubTab}
        visitedCount={visitedIds.size}
        onSelectTab={(tab) => switchHubTab(tab)}
      />
    </div>
  );
}
