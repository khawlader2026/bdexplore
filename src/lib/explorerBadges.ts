export type ExplorerBadgeId =
  | 'hill_conqueror'
  | 'sea_lover'
  | 'haor_tea'
  | 'sundarbans'
  | 'ancient_heritage'
  | 'north_explorer'
  | 'river_wanderer'
  | 'sixty_four';

export interface ExplorerBadgeDef {
  id: ExplorerBadgeId;
  titleBn: string;
  titleEn: string;
  criteriaBn: string;
  criteriaEn: string;
  requiredIds: string[];
  requiredCount: number;
  accentHex: string;
}

export interface ComputedExplorerBadge extends ExplorerBadgeDef {
  matchedCount: number;
  unlocked: boolean;
  progressPct: number;
}

const BADGE_DEFS: ExplorerBadgeDef[] = [
  {
    id: 'hill_conqueror',
    titleBn: 'পাহাড় জয়ী',
    titleEn: 'Hill Conqueror',
    criteriaBn: 'বান্দরবান, রাঙ্গামাটি ও খাগড়াছড়ি ভ্রমণ',
    criteriaEn: 'Visit Bandarban, Rangamati & Khagrachhari',
    requiredIds: ['bandarban', 'rangamati', 'khagrachhari'],
    requiredCount: 3,
    accentHex: '#34D399',
  },
  {
    id: 'sea_lover',
    titleBn: 'সমুদ্র প্রেমী',
    titleEn: 'Coast & Sea Lover',
    criteriaBn: 'উপকূলীয় যেকোনো ৩টি জেলা (কক্সবাজার, পটুয়াখালী, চট্টগ্রাম ইত্যাদি)',
    criteriaEn: 'Visit any 3 coastal districts',
    requiredIds: ['coxs-bazar', 'chattogram', 'patuakhali', 'barguna', 'bhola', 'noakhali'],
    requiredCount: 3,
    accentHex: '#38BDF8',
  },
  {
    id: 'haor_tea',
    titleBn: 'হাওর ও চা অভিযাত্রী',
    titleEn: 'Haor & Tea Explorer',
    criteriaBn: 'সিলেট, মৌলভীবাজার, সুনামগঞ্জ ও হবিগঞ্জ — ৪টি জেলা',
    criteriaEn: 'Visit all 4 districts of Sylhet Division',
    requiredIds: ['sylhet', 'moulvibazar', 'sunamganj', 'habiganj'],
    requiredCount: 4,
    accentHex: '#4ADE80',
  },
  {
    id: 'sundarbans',
    titleBn: 'সুন্দরবন পরিব্রাজক',
    titleEn: 'Sundarbans Voyager',
    criteriaBn: 'খুলনা, বাগেরহাট ও সাতক্ষীরা ভ্রমণ',
    criteriaEn: 'Visit Khulna, Bagerhat & Satkhira',
    requiredIds: ['khulna', 'bagerhat', 'satkhira'],
    requiredCount: 3,
    accentHex: '#A7F3D0',
  },
  {
    id: 'ancient_heritage',
    titleBn: 'প্রাচীন বাংলার গবেষক',
    titleEn: 'Heritage Scholar',
    criteriaBn: 'বগুড়া, নওগাঁ, রাজশাহী, কুমিল্লা বা নারায়ণগঞ্জের ৩টি জেলা',
    criteriaEn: 'Visit 3 ancient heritage districts',
    requiredIds: ['bogura', 'naogaon', 'rajshahi', 'cumilla', 'narayanganj', 'chapainawabganj'],
    requiredCount: 3,
    accentHex: '#FBBF24',
  },
  {
    id: 'north_explorer',
    titleBn: 'উত্তরাঞ্চল ভ্রমণকারী',
    titleEn: 'Northern Explorer',
    criteriaBn: 'পঞ্চগড়, দিনাজপুর, রংপুর, ঠাকুরগাঁও বা নীলফামারীর ৩টি জেলা',
    criteriaEn: 'Visit 3 northern Rangpur division districts',
    requiredIds: ['panchagarh', 'dinajpur', 'rangpur', 'thakurgaon', 'nilphamari'],
    requiredCount: 3,
    accentHex: '#F59E0B',
  },
  {
    id: 'river_wanderer',
    titleBn: 'নদীমাতৃক পথিক',
    titleEn: 'Riverland Wanderer',
    criteriaBn: 'বরিশাল, পিরোজপুর, ঝালকাঠি, চাঁদপুর বা মুন্সিগঞ্জের ৩টি জেলা',
    criteriaEn: 'Visit 3 river-delta districts',
    requiredIds: ['barishal', 'pirojpur', 'jhalokathi', 'chandpur', 'munshiganj'],
    requiredCount: 3,
    accentHex: '#2DD4BF',
  },
  {
    id: 'sixty_four',
    titleBn: 'ষোলো আনা ৬৪/৬৪',
    titleEn: 'Grand 64/64 Master',
    criteriaBn: 'সমগ্র বাংলাদেশের ৬৪টি জেলাই ভ্রমণ সম্পন্ন',
    criteriaEn: 'Visit all 64 districts of Bangladesh',
    requiredIds: [],
    requiredCount: 64,
    accentHex: '#FDE68A',
  },
];

export function computeExplorerBadges(visitedIds: Set<string>): ComputedExplorerBadge[] {
  return BADGE_DEFS.map((def) => {
    const matchedCount =
      def.id === 'sixty_four'
        ? Math.min(64, visitedIds.size)
        : def.requiredIds.filter((id) => visitedIds.has(id)).length;
    const clampedMatched = Math.min(def.requiredCount, matchedCount);
    return {
      ...def,
      matchedCount: clampedMatched,
      unlocked: matchedCount >= def.requiredCount,
      progressPct: Math.round((clampedMatched / Math.max(1, def.requiredCount)) * 100),
    };
  });
}

export function countUnlockedBadges(visitedIds: Set<string>): number {
  return computeExplorerBadges(visitedIds).filter((b) => b.unlocked).length;
}
