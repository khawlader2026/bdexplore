import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  Check,
  Copy,
  Download,
  Eye,
  Pencil,
  RotateCcw,
  Share2,
  Stamp,
  Smartphone,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { District, DivisionId } from '../data/types';
import { DIVISIONS } from '../data/divisions';
import { toBengaliDigits } from '../data/districts';
import { getBanglaCalendarDate } from '../lib/banglaDate';
import { playStampSound } from '../lib/stampSound';
import {
  downloadPassportPoster,
  getPassportFontMeta,
  PASSPORT_NAME_FONTS,
  POSTER_THEME_LIST,
  renderLandscapePassportCanvas,
  renderStoryPassportCanvas,
  type PassportNameFont,
  type PassportPosterData,
  type PassportPosterTheme,
} from '../lib/passportPoster';
import {
  computeExplorerBadges,
  type ExplorerBadgeId,
} from '../lib/explorerBadges';
import {
  deleteUserDiaryNote,
  fetchUserDiaryNotes,
  saveUserDiaryNote,
} from '../lib/firebase';
import { ExplorerLeaderboardCard } from './ExplorerLeaderboardCard';
import { TravelDiaryModal, type TravelDiaryEntry } from './TravelDiaryModal';

const BadgeGlyph: React.FC<{ id: ExplorerBadgeId; className?: string }> = ({
  id,
  className = 'w-5 h-5',
}) => {
  switch (id) {
    case 'hill_conqueror':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
          <path d="M3 19L9.5 6L14 14L17 9L21 19H3Z" />
          <path d="M7.5 10L9.5 11.5L11.5 10" />
        </svg>
      );
    case 'sea_lover':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
          <path d="M3 12C5.5 9.5 8.5 9.5 11 12C13.5 14.5 16.5 14.5 21 12" />
          <path d="M3 17C5.5 14.5 8.5 14.5 11 17C13.5 19.5 16.5 19.5 21 17" />
          <circle cx="12" cy="6" r="2.2" />
        </svg>
      );
    case 'haor_tea':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
          <path d="M12 20V9" />
          <path d="M12 13C7.5 13 5.5 10 5.5 6C9.5 6 12 8 12 13Z" />
          <path d="M12 11C16.5 11 18.5 8 18.5 4C14.5 4 12 6 12 11Z" />
        </svg>
      );
    case 'sundarbans':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
          <path d="M12 20V11" />
          <path d="M12 11C7.5 11 5.5 8.5 6.5 6C8.5 5 10.5 5.5 12 3.5C13.5 5.5 15.5 5 17.5 6C18.5 8.5 16.5 11 12 11Z" />
          <path d="M6 20H18" />
        </svg>
      );
    case 'ancient_heritage':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
          <path d="M4 19H20M6 16H18M8 13H16M10 10H14L12 4L10 10Z" />
        </svg>
      );
    case 'north_explorer':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
          <circle cx="12" cy="8.5" r="3" />
          <path d="M12 3V4M12 13V14M6.5 8.5H7.5M16.5 8.5H17.5" />
          <path d="M3 19L9 13L13 17L17 12L21 19H3Z" />
        </svg>
      );
    case 'river_wanderer':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
          <path d="M4 13C6 17.5 18 17.5 20 13H4Z" />
          <path d="M8.5 13C8.5 10.2 10 8.5 12 8.5C14 8.5 15.5 10.2 15.5 13" />
          <path d="M3 19.5C6 18 9 19.5 12 18.5C15 19.5 18 18 21 19.5" />
        </svg>
      );
    case 'sixty_four':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className}>
          <path d="M12 3L14.6 8.3L20.5 9.1L16.2 13.2L17.2 19L12 16.2L6.8 19L7.8 13.2L3.5 9.1L9.4 8.3L12 3Z" />
        </svg>
      );
  }
};

const HOLDER_NAME_STORAGE_KEY = 'bd64_passport_holder_name';
const HOLDER_FONT_STORAGE_KEY = 'bd64_passport_holder_font';
const HOLDER_PHOTO_STORAGE_KEY = 'bd64_passport_holder_photo';
const HOLDER_PHOTO_HIDDEN_KEY = 'bd64_passport_holder_photo_hidden';
const HOLDER_NAME_CLEARED_KEY = 'bd64_passport_holder_name_cleared';
const POSTER_THEME_STORAGE_KEY = 'bd64_poster_theme';
const DIARY_STORAGE_KEY = 'bd64_travel_diary';
const STAMP_SOUND_STORAGE_KEY = 'bd64_stamp_sound';

function compressPassportPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => reject(new Error('ছবিটি লোড করা যায়নি'));
      img.onload = () => {
        const size = 360;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ক্যানভাস তৈরি হয়নি'));
          return;
        }
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - side) / 2;
        const sy = (img.naturalHeight - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

const DivisionSeal: React.FC<{ id: DivisionId; className?: string }> = ({
  id,
  className = 'w-5 h-5',
}) => {
  switch (id) {
    case 'dhaka': // Mughal dome arch
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
          <path d="M5 20V13C5 9 8.5 6.5 12 4C15.5 6.5 19 9 19 13V20H5Z" />
          <path d="M9 20V14C9 12.2 10.3 11 12 11C13.7 11 15 12.2 15 14V20" />
        </svg>
      );
    case 'chattogram': // Mountain peak & wave
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
          <path d="M3 16L9 7L14 13L17 9L21 16" />
          <path d="M3 19C5 18 7 18 9 19C11 20 13 20 15 19C17 18 19 18 21 19" />
        </svg>
      );
    case 'rajshahi': // Terracotta diamond stupa
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
          <path d="M4 19H20M6 16H18M8 13H16M10 10H14L12 5L10 10Z" />
        </svg>
      );
    case 'khulna': // Mangrove tree canopy
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
          <path d="M12 19V11" />
          <path d="M12 11C8 11 5.5 9 6 6.5C8 5.5 10.5 6 12 4C13.5 6 16 5.5 18 6.5C18.5 9 16 11 12 11Z" />
          <path d="M7 19H17" />
        </svg>
      );
    case 'barishal': // Traditional country boat
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
          <path d="M4 14C6 18 18 18 20 14H4Z" />
          <path d="M8 14C8 11 10 9 12 9C14 9 16 11 16 14" />
          <path d="M3 20C6 19 9 20 12 19C15 20 18 19 21 20" />
        </svg>
      );
    case 'sylhet': // Rolling tea leaves
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
          <path d="M12 20V9" />
          <path d="M12 13C8 13 6 10 6 6C10 6 12 8 12 13Z" />
          <path d="M12 11C16 11 18 8 18 4C14 4 12 6 12 11Z" />
        </svg>
      );
    case 'rangpur': // Sun behind northern peaks
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
          <circle cx="12" cy="9" r="3" />
          <path d="M3 19L9 11L13 15L17 10L21 19H3Z" />
        </svg>
      );
    case 'mymensingh': // Flowing Brahmaputra curves
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
          <path d="M4 8C7 6 10 6 12 8C14 10 17 10 20 8" />
          <path d="M4 13C7 11 10 11 12 13C14 15 17 15 20 13" />
          <path d="M4 18C7 16 10 16 12 18C14 20 17 20 20 18" />
        </svg>
      );
  }
};

interface TravelPassportSectionProps {
  districts: District[];
  visitedIds: Set<string>;
  onToggleVisited: (district: District) => void;
  onSelectDistrict: (district: District) => void;
  authUser?: { uid: string; displayName: string | null; photoURL: string | null } | null;
  cloudSynced?: boolean;
  syncedMeta?: { holderName: string; holderFont: PassportNameFont } | null;
  leaderboardRefreshSignal?: number;
  onMetaChange?: (meta: { holderName: string; holderFont: PassportNameFont }) => void;
  onSignIn?: () => void;
}

function getExplorerRank(count: number): { titleBn: string; subtitleBn: string } {
  if (count >= 64) {
    return {
      titleBn: 'ষোলো আনা পরিব্রাজক (৬৪/৬৪)',
      subtitleBn: 'আপনি সমগ্র বাংলাদেশের প্রতিটি জেলা জয় করেছেন!',
    };
  }
  if (count >= 32) {
    return {
      titleBn: 'মহাদেশীয় অভিযাত্রী',
      subtitleBn: 'অর্ধেকেরও বেশি বাংলাদেশ আপনার পদচারণায় সমৃদ্ধ।',
    };
  }
  if (count >= 16) {
    return {
      titleBn: 'বাংলার রত্ন অন্বেষী',
      subtitleBn: 'পাহাড়, সমুদ্র ও ঐতিহ্যের পথে দারুণ অগ্রগতি।',
    };
  }
  if (count >= 5) {
    return {
      titleBn: 'নদীমাতৃক পথিক',
      subtitleBn: 'আরো কয়েকটি জেলা ঘুরে নতুন মাইলফলক স্পর্শ করুন।',
    };
  }
  return {
    titleBn: 'নবীন বাংলাদেশ ভ্রমণকারী',
    subtitleBn: 'যেসব জেলায় গিয়েছেন সেগুলোতে ক্লিক করে স্ট্যাম্প সংগ্রহ করুন।',
  };
}

export const TravelPassportSection: React.FC<TravelPassportSectionProps> = ({
  districts,
  visitedIds,
  onToggleVisited,
  onSelectDistrict,
  authUser,
  cloudSynced = false,
  syncedMeta,
  leaderboardRefreshSignal = 0,
  onMetaChange,
  onSignIn,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeDiv, setActiveDiv] = useState<DivisionId | 'all'>('all');
  const [copiedMsg, setCopiedMsg] = useState<string>('');
  const [exportingFormat, setExportingFormat] = useState<'landscape' | 'story' | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFormat, setPreviewFormat] = useState<'landscape' | 'story'>('landscape');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [photoError, setPhotoError] = useState<string>('');
  const [holderName, setHolderName] = useState<string>(() => {
    try {
      return localStorage.getItem(HOLDER_NAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [nameCleared, setNameCleared] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HOLDER_NAME_CLEARED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [customPhoto, setCustomPhoto] = useState<string>(() => {
    try {
      return localStorage.getItem(HOLDER_PHOTO_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [photoHidden, setPhotoHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HOLDER_PHOTO_HIDDEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [holderFont, setHolderFont] = useState<PassportNameFont>(() => {
    try {
      const saved = localStorage.getItem(HOLDER_FONT_STORAGE_KEY);
      if (saved === 'galada' || saved === 'tiro' || saved === 'noto') return saved;
    } catch {
      // ignore storage errors
    }
    return 'galada';
  });
  const [posterTheme, setPosterTheme] = useState<PassportPosterTheme>(() => {
    try {
      const saved = localStorage.getItem(POSTER_THEME_STORAGE_KEY);
      if (saved === 'emerald' || saved === 'terracotta' || saved === 'midnight') return saved;
    } catch {
      // ignore
    }
    return 'emerald';
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STAMP_SOUND_STORAGE_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const [diaryEntries, setDiaryEntries] = useState<Record<string, TravelDiaryEntry>>(() => {
    try {
      const raw = localStorage.getItem(DIARY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, TravelDiaryEntry>) : {};
    } catch {
      return {};
    }
  });
  const [diaryDistrict, setDiaryDistrict] = useState<District | null>(null);
  const [stampedDistrictId, setStampedDistrictId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);

  // Holographic 3D tilt state for desktop passport cover card
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });

  const banglaDateLabel = useMemo(() => getBanglaCalendarDate(), []);
  const activeFontMeta = getPassportFontMeta(holderFont);

  useEffect(() => {
    try {
      localStorage.setItem(POSTER_THEME_STORAGE_KEY, posterTheme);
    } catch {
      // ignore
    }
  }, [posterTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(STAMP_SOUND_STORAGE_KEY, soundEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(DIARY_STORAGE_KEY, JSON.stringify(diaryEntries));
    } catch {
      // ignore quota error
    }
  }, [diaryEntries]);

  const handleToggleWithStamp = (d: District) => {
    const wasVisited = visitedIds.has(d.id);
    onToggleVisited(d);
    if (!wasVisited) {
      playStampSound(soundEnabled);
      setStampedDistrictId(d.id);
      window.setTimeout(() => {
        setStampedDistrictId((cur) => (cur === d.id ? null : cur));
      }, 720);
    }
  };

  // Sync diary text notes from Firestore on Google sign-in (preserving local-only photos)
  useEffect(() => {
    const uid = authUser?.uid;
    if (!uid) return;
    let cancelled = false;
    fetchUserDiaryNotes(uid)
      .then((notes) => {
        if (cancelled || notes.length === 0) return;
        setDiaryEntries((prev) => {
          const next = { ...prev };
          for (const item of notes) {
            const existing = next[item.districtId];
            next[item.districtId] = {
              note: item.note || existing?.note || '',
              date: item.date || existing?.date || '',
              photoDataUrl: existing?.photoDataUrl,
            };
          }
          return next;
        });
      })
      .catch(() => {
        // Keep local diary gracefully if offline or rules pending
      });
    return () => {
      cancelled = true;
    };
  }, [authUser?.uid]);

  // Apply cloud-synced holder name & font when first loaded
  useEffect(() => {
    if (!syncedMeta) return;
    if (syncedMeta.holderName && !holderName.trim() && !nameCleared) {
      setHolderName(syncedMeta.holderName);
    }
    if (syncedMeta.holderFont) {
      setHolderFont(syncedMeta.holderFont);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncedMeta?.holderName, syncedMeta?.holderFont]);

  // Report holderName/font updates to parent for cloud sync
  useEffect(() => {
    if (!onMetaChange) return;
    onMetaChange({ holderName, holderFont });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holderName, holderFont]);

  const handleSaveDiary = (districtId: string, entry: TravelDiaryEntry) => {
    setDiaryEntries((prev) => ({ ...prev, [districtId]: entry }));
    if (authUser?.uid) {
      saveUserDiaryNote(authUser.uid, districtId, {
        note: entry.note,
        date: entry.date,
      }).catch(() => {
        // Local copy already saved
      });
    }
  };

  const handleDeleteDiary = (districtId: string) => {
    setDiaryEntries((prev) => {
      const next = { ...prev };
      delete next[districtId];
      return next;
    });
    if (authUser?.uid) {
      deleteUserDiaryNote(authUser.uid, districtId).catch(() => {
        // Local deletion already applied
      });
    }
  };

  const handleCoverMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 5.2,
      ry: (px - 0.5) * 6.4,
      mx: px * 100,
      my: py * 100,
      active: true,
    });
  };

  const handleCoverLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  // Auto-populate holder name from Google Sign-In when no custom name is saved or explicitly cleared
  useEffect(() => {
    if (authUser?.displayName && !holderName.trim() && !nameCleared) {
      setHolderName(authUser.displayName.trim());
    }
  }, [authUser?.displayName, holderName, nameCleared]);

  useEffect(() => {
    try {
      localStorage.setItem(HOLDER_NAME_STORAGE_KEY, holderName);
      localStorage.setItem(HOLDER_NAME_CLEARED_KEY, nameCleared ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [holderName, nameCleared]);

  useEffect(() => {
    try {
      if (customPhoto) {
        localStorage.setItem(HOLDER_PHOTO_STORAGE_KEY, customPhoto);
      } else {
        localStorage.removeItem(HOLDER_PHOTO_STORAGE_KEY);
      }
      localStorage.setItem(HOLDER_PHOTO_HIDDEN_KEY, photoHidden ? '1' : '0');
    } catch {
      // ignore quota/storage errors gracefully
    }
  }, [customPhoto, photoHidden]);

  useEffect(() => {
    try {
      localStorage.setItem(HOLDER_FONT_STORAGE_KEY, holderFont);
    } catch {
      // ignore storage errors
    }
  }, [holderFont]);

  // Effective photo: custom upload takes priority, otherwise Google profile photo unless removed
  const effectivePhotoUrl =
    customPhoto || (!photoHidden && authUser?.photoURL ? authUser.photoURL : '');

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('অনুগ্রহ করে একটি ছবি ফাইল (JPG/PNG/WEBP) নির্বাচন করুন।');
      return;
    }
    try {
      setPhotoError('');
      const compressed = await compressPassportPhoto(file);
      setCustomPhoto(compressed);
      setPhotoHidden(false);
    } catch {
      setPhotoError('ছবিটি প্রক্রিয়া করা যায়নি। অন্য ছবি দিয়ে চেষ্টা করুন।');
    }
  };

  const handleRemovePhoto = () => {
    setCustomPhoto('');
    setPhotoHidden(true);
    setPhotoError('');
  };

  const handleUseGoogleProfile = () => {
    if (!authUser) return;
    if (authUser.displayName) {
      setHolderName(authUser.displayName.trim());
      setNameCleared(false);
    }
    setCustomPhoto('');
    setPhotoHidden(false);
    setPhotoError('');
  };

  const canRestoreGoogle = Boolean(
    authUser &&
      ((authUser.displayName && authUser.displayName.trim() !== holderName.trim()) ||
        (authUser.photoURL && (customPhoto || photoHidden))),
  );

  const visitedCount = visitedIds.size;
  const completionPct = Math.round((visitedCount / Math.max(1, districts.length)) * 100);
  const rank = getExplorerRank(visitedCount);
  const explorerBadges = useMemo(() => computeExplorerBadges(visitedIds), [visitedIds]);
  const unlockedBadgesCount = explorerBadges.filter((b) => b.unlocked).length;

  const divisionProgress = useMemo(() => {
    return DIVISIONS.map((div) => {
      const list = districts.filter((d) => d.division === div.id);
      const done = list.filter((d) => visitedIds.has(d.id)).length;
      return {
        div,
        total: list.length,
        done,
        pct: Math.round((done / Math.max(1, list.length)) * 100),
      };
    });
  }, [districts, visitedIds]);

  const visibleDistricts = useMemo(() => {
    if (activeDiv === 'all') return districts;
    return districts.filter((d) => d.division === activeDiv);
  }, [districts, activeDiv]);

  const handleCopySummary = async () => {
    const visitedNames = districts
      .filter((d) => visitedIds.has(d.id))
      .map((d) => d.nameBn)
      .slice(0, 12);
    const extra = visitedCount > 12 ? ` ও আরও ${toBengaliDigits(visitedCount - 12)}টি জেলা` : '';
    const text = `আমার বাংলাদেশ ভ্রমণ পাসপোর্ট (${rank.titleBn}): ${toBengaliDigits(
      visitedCount,
    )} / ৬৪ জেলা ভ্রমণ সম্পন্ন (${toBengaliDigits(completionPct)}%)!\nভ্রমণকৃত জেলা: ${
      visitedNames.length > 0 ? visitedNames.join(', ') + extra : 'এখনো শুরু করছি'
    }\nআপনি কয়টি জেলা ঘুরেছেন? দেখুন: ${window.location.href}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'আমার বাংলাদেশ ৬৪ জেলা ভ্রমণ পাসপোর্ট',
          text,
        });
        setCopiedMsg('শেয়ার সম্পন্ন!');
      } else {
        await navigator.clipboard.writeText(text);
        setCopiedMsg('পাসপোর্ট তথ্য কপি হয়েছে!');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedMsg('পাসপোর্ট তথ্য কপি হয়েছে!');
      } catch {
        setCopiedMsg('কপি করা সম্ভব হয়নি');
      }
    }
    setTimeout(() => setCopiedMsg(''), 2600);
  };

  const posterData = useMemo<PassportPosterData>(
    () => ({
      districts,
      visitedIds,
      visitedCount,
      completionPct,
      rankTitleBn: rank.titleBn,
      rankSubtitleBn: rank.subtitleBn,
      divisionProgress,
      holderName: holderName.trim(),
      holderFont,
      holderPhotoUrl: effectivePhotoUrl || undefined,
      theme: posterTheme,
      shareUrl: typeof window !== 'undefined' ? window.location.href : undefined,
    }),
    [
      districts,
      visitedIds,
      visitedCount,
      completionPct,
      rank.titleBn,
      rank.subtitleBn,
      divisionProgress,
      holderName,
      holderFont,
      effectivePhotoUrl,
      posterTheme,
    ],
  );

  useEffect(() => {
    if (!previewOpen) return;
    let cancelled = false;
    setPreviewLoading(true);
    const timer = window.setTimeout(() => {
      const render =
        previewFormat === 'story'
          ? renderStoryPassportCanvas(posterData)
          : renderLandscapePassportCanvas(posterData);

      render
        .then((canvas) => {
          if (cancelled) return;
          setPreviewUrl(canvas.toDataURL('image/png'));
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false);
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [previewOpen, previewFormat, posterData]);

  const handleDownloadPoster = async () => {
    setExportingFormat('landscape');
    try {
      await downloadPassportPoster('landscape', posterData);
    } finally {
      setExportingFormat(null);
    }
  };

  const handleDownloadStoryPoster = async () => {
    setExportingFormat('story');
    try {
      await downloadPassportPoster('story', posterData);
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <section id="passport-section" className="scroll-mt-24 space-y-6">
      {/* Dark Emerald & Gold-Foil Travel Passport Book Header with Holographic 3D Tilt */}
      <div style={{ perspective: '1200px' }}>
        <div
          onPointerMove={handleCoverMove}
          onPointerLeave={handleCoverLeave}
          className="relative overflow-hidden rounded-2xl surface-3d-brass passport-foil-shine passport-holo-card text-white p-6 md:p-8 space-y-6"
          style={{
            transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
            ['--holo-x' as string]: `${tilt.mx.toFixed(1)}%`,
            ['--holo-y' as string]: `${tilt.my.toFixed(1)}%`,
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 passport-holo-glare"
            style={{ opacity: tilt.active ? 1 : 0 }}
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={effectivePhotoUrl ? 'ছবি পরিবর্তন করুন' : 'পাসপোর্টের ছবি যুক্ত করুন'}
              className="group relative w-16 h-16 md:w-18 md:h-18 rounded-full p-0.5 bg-gradient-to-br from-[#E8C56E] via-[#FFF0B8] to-[#8D611D] shadow-[0_6px_20px_-6px_rgba(251,191,36,0.45)] shrink-0 cursor-pointer"
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-[#061B15] flex items-center justify-center relative">
                {effectivePhotoUrl ? (
                  <img
                    src={effectivePhotoUrl}
                    alt={holderName.trim() || 'পাসপোর্টধারীর ছবি'}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Stamp className="w-6 h-6 text-amber-300" />
                )}
                <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Camera className="w-4 h-4 text-amber-200" />
                </span>
              </div>
            </button>
            <div className="space-y-1">
              <div className="text-xs text-amber-300 font-medium flex flex-wrap items-center gap-2">
                <span>ডিজিটাল ৬৪ জেলা ভ্রমণ পাসপোর্ট</span>
                <span aria-hidden="true" className="text-amber-300/45">·</span>
                <span className="text-emerald-300/90">{banglaDateLabel}</span>
                {cloudSynced && (
                  <>
                    <span aria-hidden="true" className="text-amber-300/45">·</span>
                    <span className="text-emerald-300">ক্লাউডে সিঙ্কড</span>
                  </>
                )}
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-[#ECF5F1]">{rank.titleBn}</h2>
              <p className="text-sm text-[#9CB3AA] max-w-2xl">{rank.subtitleBn}</p>
              {!editingName && (
                <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                  {holderName.trim() ? (
                    <span
                      className="text-2xl md:text-3xl leading-tight bg-gradient-to-r from-[#E8C56E] via-[#FFF0B8] to-[#D4A03D] bg-clip-text text-transparent"
                      style={{ fontFamily: activeFontMeta.cssFamily }}
                    >
                      {holderName.trim()}
                    </span>
                  ) : (
                    <span className="text-xs text-[#9CB3AA]">
                      সুন্দর বাংলা ফন্টে নাম ও ছবি যুক্ত করুন (গুগল সাইন-ইনে স্বয়ংক্রিয়ভাবে যুক্ত হবে)
                    </span>
                  )}
                  <div className="inline-flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setEditingName(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{holderName.trim() ? 'নাম ও ফন্ট বদলান' : 'নাম যোগ করুন'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 hover:text-emerald-200 underline underline-offset-4 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{effectivePhotoUrl ? 'ছবি বদলান' : 'ছবি যোগ করুন'}</span>
                    </button>
                  </div>
                </div>
              )}
              {photoError && <p className="text-xs text-rose-300 pt-1">{photoError}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPreviewFormat('landscape');
                setPreviewOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl btn-3d-surface text-[#ECF5F1] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Eye className="w-4 h-4 text-amber-300" />
              <span>প্রিভিউ দেখুন</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPoster}
              disabled={exportingFormat !== null}
              className="px-4 py-2.5 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>
                {exportingFormat === 'landscape' ? 'তৈরি হচ্ছে...' : 'পোস্টার (PNG)'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDownloadStoryPoster}
              disabled={exportingFormat !== null}
              className="px-4 py-2.5 rounded-xl btn-3d-surface text-amber-200 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Smartphone className="w-4 h-4 text-amber-300" />
              <span>
                {exportingFormat === 'story' ? 'তৈরি হচ্ছে...' : 'স্টোরি কার্ড (৯:১৬)'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-4 py-2.5 rounded-xl btn-3d-surface text-[#ECF5F1] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedMsg ? <Copy className="w-4 h-4 text-amber-300" /> : <Share2 className="w-4 h-4 text-emerald-400" />}
              <span>{copiedMsg || 'শেয়ার করুন'}</span>
            </button>
          </div>
        </div>

        {/* Inline Bengali Name, Photo & Calligraphic Font Personalizer */}
        {editingName && (
          <div className="pt-5 border-t border-amber-400/15 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end gap-4">
              <div className="flex-1 space-y-1.5">
                <label
                  htmlFor="passport-holder-name"
                  className="block text-xs font-medium text-amber-200"
                >
                  পাসপোর্টধারীর নাম (বাংলা বা ইংরেজি)
                </label>
                <input
                  id="passport-holder-name"
                  type="text"
                  maxLength={40}
                  value={holderName}
                  onChange={(e) => {
                    setHolderName(e.target.value);
                    setNameCleared(e.target.value.trim() === '');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setEditingName(false);
                  }}
                  placeholder="যেমন: কামরুল ইসলাম"
                  className="w-full max-w-md px-3.5 py-2.5 rounded-xl well-3d text-base text-[#FFF0B8] placeholder:text-[#9CB3AA]/50 focus:outline-none focus:border-amber-400/70"
                  style={{ fontFamily: activeFontMeta.cssFamily }}
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#9CB3AA]">
                  বাংলা ফন্ট স্টাইল বেছে নিন
                </span>
                <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl well-3d">
                  {PASSPORT_NAME_FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setHolderFont(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                        holderFont === f.id
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                          : 'text-[#9CB3AA] hover:text-white border border-transparent'
                      }`}
                      style={{ fontFamily: f.cssFamily }}
                    >
                      {f.labelBn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2.5 rounded-xl well-3d text-xs font-medium text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{effectivePhotoUrl ? 'ছবি বদলান' : 'ছবি আপলোড'}</span>
                </button>
                {effectivePhotoUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="px-3 py-2.5 rounded-xl well-3d text-xs text-rose-300 hover:text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ছবি সরান</span>
                  </button>
                )}
                {canRestoreGoogle && (
                  <button
                    type="button"
                    onClick={handleUseGoogleProfile}
                    className="px-3 py-2.5 rounded-xl well-3d text-xs text-amber-200 hover:text-amber-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>গুগল প্রোফাইল</span>
                  </button>
                )}
                {holderName && (
                  <button
                    type="button"
                    onClick={() => {
                      setHolderName('');
                      setNameCleared(true);
                    }}
                    className="px-3 py-2.5 rounded-xl well-3d text-xs text-[#9CB3AA] hover:text-white cursor-pointer"
                  >
                    নাম মুছুন
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="px-4 py-2.5 rounded-xl btn-3d-emerald text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Overall Progress Bar + 8 Division Mastery Tiles */}
        <div className="pt-5 border-t border-amber-400/15 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-emerald-300 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              <span>সমগ্র বাংলাদেশ অগ্রগতি</span>
            </span>
            <span className="font-mono-num font-bold text-amber-300">
              {toBengaliDigits(visitedCount)} / ৬৪ জেলা ({toBengaliDigits(completionPct)}%)
            </span>
          </div>
          <div className="w-full h-3 rounded-full well-3d overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 transition-all duration-500"
              style={{ width: `${Math.max(2, completionPct)}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-2">
            {divisionProgress.map(({ div, total, done, pct }) => (
              <button
                key={div.id}
                type="button"
                onClick={() => setActiveDiv((prev) => (prev === div.id ? 'all' : div.id))}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  activeDiv === div.id
                    ? 'bg-emerald-900/55 border-amber-400/60 shadow-[0_6px_18px_-6px_rgba(251,191,36,0.3)]'
                    : 'well-3d hover:border-emerald-400/35'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span
                    className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${
                      done > 0
                        ? 'border-amber-300/60 bg-amber-500/10 text-amber-300'
                        : 'border-emerald-400/20 bg-white/5 text-[#9CB3AA]'
                    }`}
                  >
                    <DivisionSeal id={div.id} className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-mono-num text-emerald-400 font-semibold">
                    {toBengaliDigits(done)}/{toBengaliDigits(total)}
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#ECF5F1]">{div.nameBn}</div>
                <div className="w-full h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
      </div>

      {/* Interactive 64-District Stamp Checklist Grid */}
      <div className="surface-3d rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base md:text-lg font-bold text-[#ECF5F1]">
              ভ্রমণকৃত জেলা স্ট্যাম্প টগল করুন
            </h3>
            <p className="text-xs text-[#9CB3AA]">
              ক্লিক করে স্ট্যাম্প দিন, আর ভ্রমণকৃত জেলায় স্মৃতি ডায়েরি (নোট ও ছবি) সংরক্ষণ করুন
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              title={soundEnabled ? 'স্ট্যাম্প শব্দ বন্ধ করুন' : 'স্ট্যাম্প শব্দ চালু করুন'}
              className="px-3 py-1.5 rounded-xl well-3d text-xs text-[#9CB3AA] hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#9CB3AA]" />
              )}
              <span>{soundEnabled ? 'শব্দ চালু' : 'নীরব'}</span>
            </button>
            {activeDiv !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveDiv('all')}
                className="px-3.5 py-1.5 rounded-xl btn-3d-surface text-xs font-medium text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                সব ৬৪ জেলা দেখান
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
          {visibleDistricts.map((d) => {
            const isVisited = visitedIds.has(d.id);
            const hasMemory = Boolean(diaryEntries[d.id]);
            const isJustStamped = stampedDistrictId === d.id;
            return (
              <div
                key={d.id}
                className={`relative overflow-hidden rounded-xl border p-2.5 transition-all flex flex-col justify-between gap-1.5 ${
                  isVisited
                    ? 'bg-emerald-950/65 border-emerald-400/55 shadow-[0_4px_14px_-4px_rgba(16,185,129,0.3)]'
                    : 'well-3d hover:border-emerald-400/35'
                }`}
              >
                {/* Rubber-stamp slam animation burst */}
                {isJustStamped && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
                  >
                    <span className="stamp-slam px-2 py-0.5 rounded-full border-2 border-amber-300 text-[10px] font-bold text-amber-200 bg-[#5C0D18]/80 shadow-lg">
                      ভ্রমণকৃত
                    </span>
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => handleToggleWithStamp(d)}
                  className="w-full text-left flex items-center justify-between gap-1 cursor-pointer"
                >
                  <span
                    className={`text-xs font-semibold truncate ${
                      isVisited ? 'text-emerald-300' : 'text-[#ECF5F1]'
                    }`}
                  >
                    {d.nameBn}
                  </span>
                  <span
                    className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      isVisited
                        ? 'bg-emerald-500 text-black'
                        : 'border border-emerald-400/30 bg-[#040B09]'
                    }`}
                  >
                    {isVisited && <Check className="w-3 h-3" />}
                  </span>
                </button>
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectDistrict(d)}
                    className="text-[10px] text-left text-[#9CB3AA] hover:text-emerald-300 cursor-pointer truncate"
                  >
                    {d.divisionBn}
                  </button>
                  {isVisited && (
                    <button
                      type="button"
                      onClick={() => setDiaryDistrict(d)}
                      title={hasMemory ? 'স্মৃতি দেখুন/সম্পাদনা করুন' : 'ভ্রমণ স্মৃতি লিখুন'}
                      className={`text-[10px] inline-flex items-center gap-0.5 cursor-pointer shrink-0 ${
                        hasMemory
                          ? 'text-amber-300 font-semibold'
                          : 'text-[#9CB3AA] hover:text-amber-200'
                      }`}
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>{hasMemory ? 'স্মৃতি ✓' : 'স্মৃতি'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Themed Explorer Achievement Badges */}
      <div className="surface-3d rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base md:text-lg font-bold text-[#ECF5F1]">
              অভিযাত্রী অর্জন ব্যাজ
            </h3>
            <p className="text-xs text-[#9CB3AA]">
              পাহাড়, সমুদ্র, হাওর, সুন্দরবন ও ঐতিহ্য ঘুরে বিশেষ ব্যাজ আনলক করুন
            </p>
          </div>
          <span className="text-xs font-mono-num font-bold text-amber-300">
            {toBengaliDigits(unlockedBadgesCount)} / {toBengaliDigits(explorerBadges.length)} অর্জিত
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {explorerBadges.map((badge) => (
            <div
              key={badge.id}
              title={badge.criteriaBn}
              className={`rounded-xl border p-3 text-center transition-all flex flex-col items-center gap-2 ${
                badge.unlocked
                  ? 'bg-emerald-950/60 border-amber-400/55 shadow-[0_6px_18px_-8px_rgba(251,191,36,0.38)]'
                  : 'well-3d opacity-70'
              }`}
            >
              <span
                className={`w-10 h-10 rounded-full border flex items-center justify-center ${
                  badge.unlocked
                    ? 'border-amber-300/70 bg-amber-500/15 text-amber-200'
                    : 'border-emerald-400/20 bg-white/5 text-[#9CB3AA]'
                }`}
              >
                <BadgeGlyph id={badge.id} className="w-5 h-5" />
              </span>
              <div className="space-y-0.5 w-full">
                <div
                  className={`text-[11px] font-bold leading-snug ${
                    badge.unlocked ? 'text-[#FFF0B8]' : 'text-[#ECF5F1]'
                  }`}
                >
                  {badge.titleBn}
                </div>
                <div className="text-[10px] font-mono-num text-[#9CB3AA]">
                  {badge.unlocked
                    ? 'অর্জিত ✓'
                    : `${toBengaliDigits(badge.matchedCount)}/${toBengaliDigits(badge.requiredCount)}`}
                </div>
              </div>
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${badge.progressPct}%`,
                    backgroundColor: badge.unlocked ? badge.accentHex : 'rgba(52,211,153,0.45)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Public Zero-PII Explorer Leaderboard */}
      <ExplorerLeaderboardCard
        currentUserId={authUser?.uid}
        currentVisitedCount={visitedCount}
        refreshSignal={leaderboardRefreshSignal}
        onSignIn={onSignIn}
      />

      {/* Live Heirloom Poster Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="ভ্রমণ পাসপোর্ট পোস্টার প্রিভিউ"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="w-full max-w-5xl rounded-2xl surface-3d-brass p-4 md:p-6 space-y-4 max-h-[94vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-base md:text-lg font-bold text-[#ECF5F1]">
                  {rank.titleBn} — পোস্টার প্রিভিউ
                </h3>
                <p className="text-xs text-[#9CB3AA]">
                  উচ্চ-রেজুলেশন PNG কার্ড ডাউনলোডের আগে দেখে নিন
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center p-1 rounded-xl well-3d gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewFormat('landscape')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      previewFormat === 'landscape'
                        ? 'bg-emerald-600/80 text-white'
                        : 'text-[#9CB3AA] hover:text-white'
                    }`}
                  >
                    পোস্টার (১৬:৯)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewFormat('story')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      previewFormat === 'story'
                        ? 'bg-amber-500/25 text-amber-200 border border-amber-400/35'
                        : 'text-[#9CB3AA] hover:text-white'
                    }`}
                  >
                    স্টোরি কার্ড (৯:১৬)
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    previewFormat === 'story'
                      ? handleDownloadStoryPoster()
                      : handleDownloadPoster()
                  }
                  disabled={exportingFormat !== null || previewLoading}
                  className="px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>ডাউনলোড করুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="w-9 h-9 rounded-xl well-3d flex items-center justify-center text-[#9CB3AA] hover:text-white cursor-pointer"
                  aria-label="বন্ধ করুন"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 flex items-center justify-center overflow-auto rounded-xl well-3d p-3">
              {previewLoading || !previewUrl ? (
                <div className="py-20 text-sm text-amber-200/85">
                  পোস্টার আর্টওয়ার্ক তৈরি হচ্ছে...
                </div>
              ) : (
                <img
                  src={previewUrl}
                  alt={`${rank.titleBn} ভ্রমণ পাসপোর্ট পোস্টার`}
                  className={`rounded-lg shadow-2xl border border-amber-400/20 ${
                    previewFormat === 'story'
                      ? 'max-h-[60vh] w-auto object-contain'
                      : 'w-full max-w-4xl h-auto object-contain'
                  }`}
                />
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg well-3d text-xs text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{effectivePhotoUrl ? 'ছবি বদলান' : 'ছবি যুক্ত করুন'}</span>
                </button>
                <label
                  htmlFor="modal-passport-name"
                  className="text-xs text-amber-200/90 whitespace-nowrap shrink-0"
                >
                  নাম:
                </label>
                <input
                  id="modal-passport-name"
                  type="text"
                  maxLength={40}
                  value={holderName}
                  onChange={(e) => {
                    setHolderName(e.target.value);
                    setNameCleared(e.target.value.trim() === '');
                  }}
                  placeholder="আপনার নাম লিখুন (যেমন: কামরুল ইসলাম)"
                  className="w-full max-w-[230px] px-3 py-1.5 rounded-lg well-3d text-sm text-[#FFF0B8] placeholder:text-[#9CB3AA]/50 focus:outline-none focus:border-amber-400/70"
                  style={{ fontFamily: activeFontMeta.cssFamily }}
                />
                {canRestoreGoogle && (
                  <button
                    type="button"
                    onClick={handleUseGoogleProfile}
                    className="px-2.5 py-1.5 rounded-lg well-3d text-xs text-amber-200 hover:text-amber-100 inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>গুগল</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg well-3d">
                  {POSTER_THEME_LIST.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setPosterTheme(theme.id)}
                      className={`px-2 py-1 rounded-md text-[11px] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        posterTheme === theme.id
                          ? 'bg-white/12 text-[#FFF0B8] border border-amber-400/40'
                          : 'text-[#9CB3AA] hover:text-white border border-transparent'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: theme.swatchHex }}
                      />
                      <span>{theme.labelBn}</span>
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-lg well-3d">
                  {PASSPORT_NAME_FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setHolderFont(f.id)}
                      className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        holderFont === f.id
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                          : 'text-[#9CB3AA] hover:text-white border border-transparent'
                      }`}
                      style={{ fontFamily: f.cssFamily }}
                    >
                      {f.labelBn}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Personal Mini Travel Diary Modal for Visited Districts */}
      <TravelDiaryModal
        district={diaryDistrict}
        entry={diaryDistrict ? diaryEntries[diaryDistrict.id] : undefined}
        onClose={() => setDiaryDistrict(null)}
        onSave={handleSaveDiary}
        onDelete={handleDeleteDiary}
      />
    </section>
  );
};
