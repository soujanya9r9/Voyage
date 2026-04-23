export type Transport = "flight" | "train" | "car" | "mixed" | "any";
export type Pace = "relaxed" | "balanced" | "packed";
export type Tier = "budget" | "balanced" | "luxury";

export type TravelMode =
  | "flight"
  | "train"
  | "bus"
  | "car"
  | "ferry"
  | "rideshare"
  | "other";
export type TravelLabel = "cheapest" | "fastest" | "premium";
export type AccomType =
  | "hostel"
  | "guesthouse"
  | "hotel"
  | "apartment"
  | "resort"
  | "villa"
  | "other";
export type AccomLabel = "cheapest" | "comfort" | "luxury";

export interface TripRequest {
  destination: string;
  origin?: string | null;
  start_date: string; // YYYY-MM-DD
  end_date: string;
  budget: number;
  currency: string;
  travelers: number;
  transport: Transport;
  interests: string[];
  pace: Pace;
  notes?: string | null;
}

export interface Activity {
  title: string;
  description: string;
  estimated_cost: number;
  duration_minutes: number;
}

export interface DayPlan {
  day: number;
  date: string;
  morning: Activity[];
  afternoon: Activity[];
  evening: Activity[];
  accommodation: string | null;
  transport_notes: string | null;
}

export interface PlanOption {
  tier: Tier;
  summary: string;
  total_estimated_cost: number;
  days: DayPlan[];
  highlights: string[];
}

export interface TravelOption {
  label: TravelLabel;
  mode: TravelMode;
  provider: string;
  estimated_price: number;
  duration_minutes: number;
  notes?: string | null;
}

export interface AccommodationOption {
  label: AccomLabel;
  name: string;
  type: AccomType;
  estimated_price_per_night: number;
  total_estimated_price: number;
  rating?: number | null;
  neighborhood?: string | null;
  notes?: string | null;
}

export interface ItineraryResponse {
  destination: string;
  origin?: string | null;
  start_date: string;
  end_date: string;
  currency: string;
  plans: PlanOption[];
  travel_options?: TravelOption[];
  accommodation_options?: AccommodationOption[];
}

export interface CreateItineraryResult {
  id: string;
  itinerary: ItineraryResponse;
}

export interface SavedTripSummary {
  id: string;
  destination: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

export interface SavedTripDetail extends SavedTripSummary {
  request: TripRequest;
  itinerary: ItineraryResponse;
}

export interface GeocodeResult {
  name: string;
  display_name: string;
  lat: number;
  lon: number;
  country?: string | null;
  type?: string | null;
}

export interface ParsedPrompt {
  destination?: string | null;
  origin?: string | null;
  start_date?: string | null; // YYYY-MM-DD
  end_date?: string | null;
  duration_days?: number | null;
  budget?: number | null;
  currency?: string | null;
  travelers?: number | null;
  interests: string[];
  pace?: Pace | null;
  transport?: Transport | null;
  notes?: string | null;
}
