import type {
  CreateItineraryResult,
  GeocodeResult,
  ParsedPrompt,
  SavedTripDetail,
  SavedTripSummary,
  TripRequest,
} from "./types";

const BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

/** Human-friendly API error with HTTP status attached. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

function prettifyField(loc: unknown[]): string {
  // loc is like ["body", "budget"] or ["body", "interests", 0]
  const parts = loc.filter((p) => p !== "body").map(String);
  if (parts.length === 0) return "";
  const label = parts.join(".").replace(/_/g, " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = res.statusText || `Request failed (${res.status})`;
    try {
      const body = await res.json();
      const d = (body as { detail?: unknown }).detail;
      if (typeof d === "string" && d.trim()) {
        message = d;
      } else if (Array.isArray(d)) {
        // FastAPI 422 validation error shape
        const parts = d
          .map((e: { loc?: unknown[]; msg?: string }) => {
            const field = prettifyField(e.loc ?? []);
            const msg = e.msg ?? "Invalid value";
            return field ? `${field}: ${msg}` : msg;
          })
          .filter(Boolean);
        if (parts.length) message = parts.join(" · ");
      } else if (d && typeof d === "object") {
        message = JSON.stringify(d);
      }
    } catch {
      /* body wasn't JSON; keep statusText */
    }

    if (res.status === 502) {
      message = `Our AI is unavailable right now. ${message}`;
    } else if (res.status === 404) {
      message = message || "Not found.";
    } else if (res.status >= 500) {
      message = `Something went wrong on the server. ${message}`;
    }

    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

function toNetworkError(e: unknown): never {
  if (e instanceof ApiError) throw e;
  const msg =
    e instanceof Error && e.message
      ? `Can't reach the Voyage server — ${e.message}`
      : "Can't reach the Voyage server. Is the backend running on port 8000?";
  throw new ApiError(msg, 0);
}

export function createItinerary(req: TripRequest): Promise<CreateItineraryResult> {
  return fetch(`${BASE}/api/itineraries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  })
    .then((r) => handle<CreateItineraryResult>(r))
    .catch(toNetworkError);
}

export function listTrips(): Promise<SavedTripSummary[]> {
  return fetch(`${BASE}/api/itineraries`)
    .then((r) => handle<SavedTripSummary[]>(r))
    .catch(toNetworkError);
}

export function getTrip(id: string): Promise<SavedTripDetail> {
  return fetch(`${BASE}/api/itineraries/${id}`)
    .then((r) => handle<SavedTripDetail>(r))
    .catch(toNetworkError);
}

export function deleteTrip(id: string): Promise<void> {
  return fetch(`${BASE}/api/itineraries/${id}`, { method: "DELETE" })
    .then((r) => handle<void>(r))
    .catch(toNetworkError);
}

export function geocodeDestination(q: string): Promise<GeocodeResult> {
  return fetch(`${BASE}/api/geocode?q=${encodeURIComponent(q)}`)
    .then((r) => handle<GeocodeResult>(r))
    .catch(toNetworkError);
}

export function parsePrompt(q: string): Promise<ParsedPrompt> {
  return fetch(`${BASE}/api/parse`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q }),
  })
    .then((r) => handle<ParsedPrompt>(r))
    .catch(toNetworkError);
}
