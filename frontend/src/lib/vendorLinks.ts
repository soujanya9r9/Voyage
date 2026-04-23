/**
 * Deep-link builders for third-party travel vendors. These don't give live
 * prices — they open the vendor's own search UI with the user's trip
 * parameters pre-filled, so they can see real inventory.
 */

function enc(s: string): string {
  return encodeURIComponent(s);
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface TripLinkContext {
  origin?: string | null;
  destination: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  travelers: number;
}

// ------------------- TRANSPORT LINKS -------------------

/** Google Flights — simple text-query search. Works without IATA codes. */
export function googleFlightsUrl(ctx: TripLinkContext): string {
  const parts: string[] = ["Flights"];
  if (ctx.origin) parts.push(`from ${ctx.origin}`);
  parts.push(`to ${ctx.destination}`);
  if (ctx.startDate) parts.push(`on ${ctx.startDate}`);
  if (ctx.endDate && ctx.endDate !== ctx.startDate) parts.push(`return ${ctx.endDate}`);
  return `https://www.google.com/travel/flights?q=${enc(parts.join(" "))}`;
}

/** Rome2Rio — multi-modal (flights, trains, buses, ferries, driving). Needs both endpoints. */
export function rome2rioUrl(ctx: TripLinkContext): string | null {
  if (!ctx.origin) return null;
  return `https://www.rome2rio.com/map/${enc(ctx.origin)}/${enc(ctx.destination)}`;
}

/** Skyscanner destination page (no origin needed). */
export function skyscannerUrl(ctx: TripLinkContext): string {
  return `https://www.skyscanner.net/flights-to/${slug(ctx.destination)}/`;
}

/** Pick the right transport link given the travel mode + origin presence. */
export function bestTransportLink(
  mode: string,
  ctx: TripLinkContext,
): { label: string; url: string } {
  const isFlight = mode === "flight";
  if (!ctx.origin) {
    return isFlight
      ? { label: "Search Google Flights", url: googleFlightsUrl(ctx) }
      : { label: "Search Skyscanner", url: skyscannerUrl(ctx) };
  }
  if (isFlight) return { label: "Search Google Flights", url: googleFlightsUrl(ctx) };
  const r2r = rome2rioUrl(ctx);
  if (r2r) return { label: "Compare on Rome2Rio", url: r2r };
  return { label: "Search Google Flights", url: googleFlightsUrl(ctx) };
}

// ------------------- ACCOMMODATION LINKS -------------------

/** Booking.com — accepts free-text destination + checkin/checkout + group size. */
export function bookingUrl(ctx: TripLinkContext): string {
  const q = new URLSearchParams({
    ss: ctx.destination,
    checkin: ctx.startDate,
    checkout: ctx.endDate,
    group_adults: String(Math.max(1, ctx.travelers)),
    no_rooms: "1",
    group_children: "0",
  });
  return `https://www.booking.com/searchresults.html?${q.toString()}`;
}

/** Airbnb search. */
export function airbnbUrl(ctx: TripLinkContext): string {
  const q = new URLSearchParams({
    checkin: ctx.startDate,
    checkout: ctx.endDate,
    adults: String(Math.max(1, ctx.travelers)),
  });
  return `https://www.airbnb.com/s/${enc(ctx.destination)}/homes?${q.toString()}`;
}

/** Google Hotels. */
export function googleHotelsUrl(ctx: TripLinkContext): string {
  const parts = [
    `Hotels in ${ctx.destination}`,
    `check-in ${ctx.startDate}`,
    `check-out ${ctx.endDate}`,
  ];
  return `https://www.google.com/travel/hotels?q=${enc(parts.join(" "))}`;
}

/** Primary + alternate accommodation links, depending on option type. */
export function accommodationLinks(
  type: string,
  ctx: TripLinkContext,
): Array<{ label: string; url: string }> {
  const primary = { label: "Book on Booking.com", url: bookingUrl(ctx) };
  const alt =
    type === "apartment" || type === "villa"
      ? { label: "Search on Airbnb", url: airbnbUrl(ctx) }
      : { label: "Compare on Google Hotels", url: googleHotelsUrl(ctx) };
  return [primary, alt];
}

// ------------------- FALLBACK CARD DATA (no LLM options) -------------------

export interface VendorFallbackCard {
  key: string;
  title: string;
  vendor: string;
  blurb: string;
  url: string;
}

/** Three transport vendor cards usable even when the LLM didn't return options. */
export function transportFallbackCards(ctx: TripLinkContext): VendorFallbackCard[] {
  const r2r = rome2rioUrl(ctx);
  return [
    {
      key: "flights",
      title: "Flights",
      vendor: "Google Flights",
      blurb: "Compare airlines & fares with live prices.",
      url: googleFlightsUrl(ctx),
    },
    {
      key: "multimodal",
      title: "Trains, buses & driving",
      vendor: r2r ? "Rome2Rio" : "Skyscanner",
      blurb: r2r
        ? "All routes between your origin and destination."
        : "Every flight to your destination, any origin.",
      url: r2r ?? skyscannerUrl(ctx),
    },
    {
      key: "compare",
      title: "Compare everywhere",
      vendor: "Skyscanner",
      blurb: "Flexible dates, cheapest airports, everywhere mode.",
      url: skyscannerUrl(ctx),
    },
  ];
}

/** Three accommodation vendor cards usable even when the LLM didn't return options. */
export function accommodationFallbackCards(ctx: TripLinkContext): VendorFallbackCard[] {
  return [
    {
      key: "hotels",
      title: "Hotels",
      vendor: "Booking.com",
      blurb: "Biggest inventory, free cancellation on most stays.",
      url: bookingUrl(ctx),
    },
    {
      key: "homes",
      title: "Homes & apartments",
      vendor: "Airbnb",
      blurb: "Whole-place stays, long-stay discounts.",
      url: airbnbUrl(ctx),
    },
    {
      key: "compare",
      title: "Compare prices",
      vendor: "Google Hotels",
      blurb: "See the same hotel across platforms side by side.",
      url: googleHotelsUrl(ctx),
    },
  ];
}
