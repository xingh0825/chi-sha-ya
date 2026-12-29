export type GroupSize = 'small' | 'medium' | 'large';

export type WeatherCondition = 'sunny' | 'rain' | 'windy' | 'hot' | 'cold';

export type ManualWeatherPreset = 'sunny' | 'rain' | 'windy' | 'hot';

export interface Restaurant {
  id: string;
  name: string;
  category: string;
  minPeople: number;
  maxPeople: number;
  indoor: boolean;
  walkMinutes: number;
  tags: string[];
  weight: number;
  location?: string;
  reason?: string;
}

export interface WeatherState {
  status: 'loading' | 'live' | 'manual' | 'error';
  condition: WeatherCondition;
  conditionLabel: string;
  temperature: number;
  apparentTemperature?: number;
  precipitation: number;
  windSpeed: number;
  weatherCode?: number;
  broadcast: string;
  isManualOverride: boolean;
  errorMessage?: string;
  updatedAt?: string;
}

export interface HistoryEntry {
  restaurantId: string;
  timestamp: number;
}

export interface WeightedCandidate {
  restaurant: Restaurant;
  effectiveWeight: number;
  weatherBoosted: boolean;
  recentCount: number;
  probabilityPct: number;
}

export interface DecisionOutcome {
  restaurant: Restaurant;
  weatherBoosted: boolean;
  recentCount: number;
  decidedAt: number;
}

export interface FilterState {
  groupSize: GroupSize;
  indoorOnly: boolean;
}
