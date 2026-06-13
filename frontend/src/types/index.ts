export type Region = 'north' | 'mount_lebanon' | 'beirut' | 'south';
export type EntranceFee = 'free' | 'paid' | 'unknown';
export type CrowdLevel = 'empty' | 'quiet' | 'moderate' | 'busy' | 'packed';

export interface Amenities {
  has_parking: boolean;
  has_showers: boolean;
  has_toilets: boolean;
  has_restaurants: boolean;
  has_cafes: boolean;
  has_sun_beds: boolean;
  has_water_sports: boolean;
  has_lifeguard: boolean;
  is_pet_friendly: boolean;
  is_family_friendly: boolean;
}

export interface BeachStats {
  avg_overall_rating: number | null;
  avg_cleanliness_score: number | null;
  avg_water_quality: number | null;
  most_common_crowd_level: CrowdLevel | null;
  total_reviews: number;
}

export interface Beach {
  id: string;
  name_en: string;
  name_ar: string;
  region: Region;
  description_en: string;
  description_ar: string;
  latitude: number;
  longitude: number;
  cover_image_url: string;
  entrance_fee: EntranceFee;
  is_public: boolean;
  created_at: string;
  stats: BeachStats;
  amenities: Amenities | null;
}

export interface MapPin {
  id: string;
  name_en: string;
  name_ar: string;
  region: Region;
  latitude: number;
  longitude: number;
  avg_rating: number | null;
  total_reviews: number;
}

export interface Review {
  id: string;
  beach_id: string;
  display_name: string;
  overall_rating: number;
  cleanliness_score: number;
  crowd_level: CrowdLevel;
  water_quality: number;
  comment_en: string | null;
  comment_ar: string | null;
  visit_date: string;
  created_at: string;
}

export interface ReviewCreate {
  beach_id: string;
  display_name: string;
  overall_rating: number;
  cleanliness_score: number;
  crowd_level: CrowdLevel;
  water_quality: number;
  comment_en?: string | null;
  comment_ar?: string | null;
  visit_date: string;
}

export interface ReviewPage {
  items: Review[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface BeachFilters {
  region: Region | null;
  entrance_fee: 'free' | 'paid' | null;
  min_rating: number; // 0 = no filter
  amenities: (keyof Amenities)[];
  search: string;
}

export const AMENITY_KEYS: (keyof Amenities)[] = [
  'has_parking',
  'has_showers',
  'has_toilets',
  'has_restaurants',
  'has_cafes',
  'has_sun_beds',
  'has_water_sports',
  'has_lifeguard',
  'is_pet_friendly',
  'is_family_friendly',
];

export const CROWD_LEVELS: CrowdLevel[] = ['empty', 'quiet', 'moderate', 'busy', 'packed'];

export const CROWD_COLORS: Record<CrowdLevel, string> = {
  empty: '#52B788',
  quiet: '#8AC926',
  moderate: '#F2C14E',
  busy: '#F77F00',
  packed: '#E63946',
};

export const REGION_COLORS: Record<Region, string> = {
  north: '#0077B6',
  mount_lebanon: '#52B788',
  beirut: '#F77F00',
  south: '#9B5DE5',
};
