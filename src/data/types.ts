export type DivisionId =
  | 'dhaka'
  | 'chattogram'
  | 'rajshahi'
  | 'khulna'
  | 'barishal'
  | 'sylhet'
  | 'rangpur'
  | 'mymensingh';

export interface DivisionMeta {
  id: DivisionId;
  nameBn: string;
  nameEn: string;
  color: string;
  accentHex: number;
  summaryBn: string;
  centerLat: number;
  centerLng: number;
}

export interface Attraction {
  id: string;
  nameBn: string;
  categoryBn: string;
  summaryBn: string;
  howToGoBn: string;
  bestTimeBn: string;
  entryInfoBn: string;
  relX: number; // -1 to 1 relative coordinate on district mini-map
  relY: number; // -1 to 1 relative coordinate on district mini-map
}

export interface LocalFood {
  nameBn: string;
  typeBn: string;
  descriptionBn: string;
  whereToTryBn: string;
}

export interface TransportGuide {
  fromDhakaDistanceKm: number;
  travelTimeBn: string;
  byBusBn: string;
  byTrainBn: string;
  byAirOrRiverBn: string;
  localTransportBn: string;
  estimatedFareBn: string;
}

export interface HotelOption {
  id: string;
  nameBn: string;
  typeBn: 'রিসোর্ট' | 'হোটেল' | 'ইকো-কটেজ' | 'বুটিক হোটেল';
  rating: number;
  pricePerNightBdt: number;
  areaBn: string;
  amenitiesBn: string[];
  roomTypesBn: string[];
  descriptionBn: string;
}

export interface QuizQuestion {
  id: string;
  questionBn: string;
  optionsBn: [string, string, string, string];
  correctIndex: number;
  explanationBn: string;
}

export interface District {
  id: string;
  nameBn: string;
  nameEn: string;
  division: DivisionId;
  divisionBn: string;
  establishedYear: string;
  areaSqKm: number;
  lat: number;
  lng: number;
  elevationLevel: number; // 1 = delta/coastal, 2 = plain, 3 = highland/hills
  taglineBn: string;
  famousForBn: string;
  historyBn: string;
  riversBn: string[];
  neighborsBn: string[];
  heroImage?: string;
  attractions: Attraction[];
  foods: LocalFood[];
  transport: TransportGuide;
  hotels: HotelOption[];
  quiz: QuizQuestion[];
}
