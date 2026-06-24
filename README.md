# Voyage — AI Travel Planner (Souj)

An AI-native travel planning web app. Users describe a trip in natural language, and Voyage responds with **three full itineraries** (budget, balanced, luxury), **transport options** (cheapest, fastest, premium), **accommodation picks** (budget, comfort, luxury), and deep-links out to real booking vendors — all grounded against a validated real-world destination.

The product goal is "an AI companion for travel" — something that feels more like a thoughtful friend than a form filler, with real reasoning on display and zero busywork to start.

---

## Table of Contents

- [Overview](#overview)
- [Epics, Features, User Stories & Effort](#epics-features-user-stories--effort)
- [Architecture](#architecture)
  - [High-level diagram](#high-level-diagram)
  - [Request flows](#request-flows)
  - [Data model](#data-model)
- [Functional Requirements](#functional-requirements)
- [Non-Functional Requirements](#non-functional-requirements)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Design Decisions & Trade-offs](#design-decisions--trade-offs)
- [Known Limitations](#known-limitations)
- [Future Work](#future-work)

---

## Overview

Given a trip brief (destination, optional origin, dates, budget, travelers, interests, transport preference, pace, free-text notes), Voyage:

1. **Validates** the destination against OpenStreetMap so typos and imaginary places are rejected with a friendly error.
2. **Calls Azure OpenAI** with a structured-JSON schema to generate:
   - Three full day-by-day itineraries tiered as budget / balanced / luxury
   - Three transport options labelled cheapest / fastest / premium
   - Three accommodation options labelled budget / comfort / luxury
   - A narrative summary, highlight list, and per-plan estimated total cost
3. **Persists** each generated trip to a local SQLite database (saved to `/saved`).
4. **Presents** the result as a cinematic, animated timeline with tier switcher, budget meter, RAG-reasoning explainer, map preview, and deep-links to Google Flights, Rome2Rio, Skyscanner, Booking.com, Airbnb and Google Hotels.

Prices are AI-estimated; the vendor links take users to live inventory search pages so they can actually book.

---

## Epics, Features, User Stories & Effort

Voyage's scope is organised as **6 epics** containing **~30 features** and **~25 user stories**. Effort is tracked in Fibonacci story points; one point roughly equals half a focused dev-day (so 2 pts ≈ one day, 8 pts ≈ four days, 13 pts ≈ one week).

### Effort at a glance

| Epic | Features | Story Points | ≈ Dev-days |
|---|---:|---:|---:|
| **E1** Conversational Trip Input         | 8 | 29 | ~15 |
| **E2** AI Itinerary Generation           | 5 | 26 | ~13 |
| **E3** Travel & Accommodation Options    | 5 | 21 | ~11 |
| **E4** Trip Library                      | 3 |  8 |  ~4 |
| **E5** Premium UI/UX                     | 8 | 34 | ~17 |
| **E6** Reliability & Error Handling      | 5 | 14 |  ~7 |
| **Total**                                | **34** | **132** | **~67** |

Rough solo-dev calendar: **~13 working weeks** including design passes, copy tuning, and defect fixes. Most of the weight is in UI polish (E5) and getting the LLM loop reliable (E2 + E6).

---

### Epic E1 — Conversational Trip Input

> **Goal:** Let people start a trip plan in the most natural way possible — describing the trip in one sentence — while still supporting a structured form for precision edits.

**Features**

| ID   | Feature                                  | Pts |
|------|------------------------------------------|----:|
| F1.1 | Landing smart input with rotating prompts | 3 |
| F1.2 | Suggestion chips                          | 2 |
| F1.3 | Chat-bubble Plan form                     | 5 |
| F1.4 | Optional Origin field                     | 2 |
| F1.5 | Destination geocoding (Nominatim)         | 3 |
| F1.6 | Prompt parsing (LLM structured extract)   | 5 |
| F1.7 | Date resolution (vague / relative / best) | 3 |
| F1.8 | Auto-pipeline parse → validate → generate | 3 |
| F1.9 | Client-side field validation              | 3 |

**User Stories**

**US-1.1 — Natural-language start** · *5 pts*
> *As a first-time visitor, I want to describe my trip in one sentence and land in a pre-filled plan form, so I don't have to fill a long form to get going.*
- Pressing Enter on the landing input navigates to `/plan?q=…` and starts the auto-pipeline.
- The TravelLoader appears within 200 ms of submit; form values fill progressively behind it.
- Itinerary generation begins without a second click.

**US-1.2 — Example prompts** · *2 pts*
> *As a traveler unsure where to start, I want to see example prompts so I understand what the AI accepts.*
- At least 6 representative chips are visible above the fold.
- Clicking a chip seeds the input and runs the same auto-pipeline.

**US-1.3 — Exact date honouring** · *3 pts*
> *As a traveler with fixed dates, when I say "May 10 – 17 in Tokyo" the plan uses those exact dates.*
- Parser returns `start_date`/`end_date` = 2026-05-10 / 2026-05-17.
- Plan form shows those dates and the itinerary has exactly 8 day entries.

**US-1.4 — "Best time" resolution** · *3 pts*
> *As a flexible traveler, when I say "best time for Bali, 10 days" the AI picks the ideal season.*
- Parser returns a 10-day window inside Bali's shoulder/dry season.
- Duration is always honoured even when a season is inferred.

**US-1.5 — Vague & relative dates** · *3 pts*
> *As a user typing "next month" or "in December" I expect concrete dates to be chosen for me.*
- "Next month" resolves to a mid-next-month window.
- "In December" produces a 7-day mid-December window unless duration is stated.
- Any past-dated output is nulled on the backend so the frontend's defaults kick in.

**US-1.6 — Destination validation** · *3 pts*
> *As a careful traveler, typos and imaginary places should be rejected before the expensive AI step.*
- `GET /api/geocode?q=` responds < 1 s for real places.
- Unknown places return 404 with the friendly `"We couldn't find '…'"` message.
- The itinerary call never fires when geocoding fails.

**US-1.7 — Precision edits** · *5 pts*
> *As a planner, I want a structured form to tweak every field the AI inferred before generating.*
- Chat-bubble form exposes destination, origin, dates, budget, currency, travelers, transport, interests, pace, notes.
- Inline per-field validation prevents invalid submits.
- Live trip-summary preview updates as I type.

**Epic total: 29 pts**

---

### Epic E2 — AI Itinerary Generation

> **Goal:** Reliably convert a trip brief into three day-by-day itineraries (budget / balanced / luxury) grounded in the user's preferences, with strict schema compliance.

**Features**

| ID   | Feature                                           | Pts |
|------|---------------------------------------------------|----:|
| F2.1 | Three-tier plan generation                         | 5 |
| F2.2 | Per-day Morning / Afternoon / Evening breakdown    | 5 |
| F2.3 | JSON schema-constrained decoding + validation retry| 5 |
| F2.4 | Prompt optimisation (token reduction + clarity)    | 3 |
| F2.5 | Pydantic schema as single source of truth          | 3 |
| F2.6 | Cost roll-up (activities + lodging → plan total)   | 2 |
| F2.7 | Highlights & narrative summary per plan            | 3 |

**User Stories**

**US-2.1 — Three-tier choice** · *5 pts*
> *As a traveler, I want budget, balanced, and luxury variants of the same trip so I can choose.*
- Every `/api/itineraries` response has exactly 3 `plans` in the fixed order budget → balanced → luxury.
- Each plan has a distinct character (lodging type, transport feel, activity mix).

**US-2.2 — Scannable day structure** · *5 pts*
> *As a planner, I want each day split into morning / afternoon / evening with concrete activities.*
- Every day from start_date through end_date (inclusive) appears in each plan's `days`.
- Each day has ≥ 1 activity across the three slots.
- Activity cards render title, 1-2 sentence description, estimated cost, duration.

**US-2.3 — No "AI returned garbage" failures** · *5 pts*
> *As a user, I expect the AI to produce valid data every time or fail with a useful error.*
- Primary call uses `json_schema` strict mode.
- Validation failure triggers one retry with the error message fed back to the model.
- Persistent failures return HTTP 502 with `"Our AI is unavailable right now…"` which the frontend surfaces verbatim.

**US-2.4 — Fast response** · *3 pts*
> *As a user, I don't want to wait 30+ seconds to see results.*
- System + user prompts are minimal but explicit.
- Temperature tuned for deterministic output (fewer retries).
- A 3-day trip generates in under ~15 s against `gpt-4o-mini`.

**US-2.5 — Budget awareness** · *3 pts*
> *As a budget-conscious traveler, I want to see if the AI's plan fits my stated budget.*
- `total_estimated_cost` in each plan is a sum-consistent number.
- Results page's BudgetMeter colours the bar and flags over-budget with the shortfall amount.

**Epic total: 26 pts**

---

### Epic E3 — Travel & Accommodation Options

> **Goal:** Alongside the itinerary, surface realistic transport and stay options tiered the same way, and send users to live booking inventory.

**Features**

| ID   | Feature                                           | Pts |
|------|---------------------------------------------------|----:|
| F3.1 | Three travel options (cheapest/fastest/premium)   | 5 |
| F3.2 | Three accommodation picks (budget/comfort/luxury) | 5 |
| F3.3 | Vendor deep-link builders                          | 3 |
| F3.4 | OptionsTeaser row above the timeline               | 3 |
| F3.5 | Fallback vendor-search cards when AI data absent   | 3 |
| F3.6 | Type-based alt links (Airbnb vs Google Hotels)     | 2 |

**User Stories**

**US-3.1 — Pick a way to get there** · *5 pts*
> *As a planner, I want 3 transport options with provider, price per person, and duration, so I can compare at a glance.*
- Each card shows mode icon, real provider name, estimated_price in the request currency, door-to-door duration.
- Tier labels visibly colour-coded (emerald cheapest, sun fastest, fuchsia premium).

**US-3.2 — Pick a place to stay** · *5 pts*
> *As a planner, I want 3 stays with price/night, total, rating, and neighborhood.*
- Each card shows type badge, star-rating row, per-night and total price.
- Budget / Comfort / Luxury labels match tier colours.

**US-3.3 — Go book** · *3 pts*
> *As a user who's decided, I want one click to jump to a live vendor search pre-filled with my trip.*
- Flight cards → Google Flights with origin/destination/dates in the query.
- Accommodation primary → Booking.com with check-in, check-out, group size.
- Apartments/villas → Airbnb; hotels/hostels → Google Hotels.
- All links open in a new tab with `rel="noopener noreferrer"`.

**US-3.4 — Quick preview above the fold** · *3 pts*
> *As a skimmer, I want a compact summary of best travel and stay prices above the itinerary, without scrolling past the day-by-day.*
- Two teaser cards under the header show "From $X" + three mini-chips per section.
- Clicking a teaser smooth-scrolls to the corresponding full section.

**US-3.5 — Graceful when AI omits** · *3 pts*
> *As a user looking at an old trip or a minimal generation, I should still see useful vendor links.*
- When the AI didn't return options, the section shows 3 "Search on X" cards built from trip context.
- The teaser shows "search" in place of prices and still scrolls to the fallback cards.

**Epic total: 21 pts**

---

### Epic E4 — Trip Library

> **Goal:** Every generated trip is saved; users can revisit or remove saved trips.

**Features**

| ID   | Feature                          | Pts |
|------|----------------------------------|----:|
| F4.1 | Auto-save on generation          | 2 |
| F4.2 | List saved trips (newest first)  | 2 |
| F4.3 | Open and delete actions          | 2 |
| F4.4 | Passport-stamp saved card design | 2 |

**User Stories**

**US-4.1 — Never retype a trip** · *2 pts*
> *As a returning user, I want my generated trips to be listed so I can re-open them without regenerating.*
- `/saved` shows every `Trip` row, newest at top.
- Each card links to `/results/:id` which re-renders from stored JSON (no LLM call).

**US-4.2 — Clean list management** · *3 pts*
> *As a user, I want Open and Delete to be clearly separate, no overlap.*
- Footer row places "Open" (teal pill) and delete (rust icon button) side-by-side, not stacked.
- Delete asks for confirm before firing `DELETE /api/itineraries/:id`.

**US-4.3 — Empty-state reassurance** · *2 pts*
> *As a new user, when I have no trips I want a friendly empty state with a primary CTA.*
- Empty state card has an emoji, explainer text, and a "Plan your first trip" button.

**Epic total: 8 pts**

---

### Epic E5 — Premium UI/UX

> **Goal:** Look and feel like a product people want to use daily — warm fjord palette, travel-journal aesthetic, calm animation budget.

**Features**

| ID   | Feature                                   | Pts |
|------|-------------------------------------------|----:|
| F5.1 | Fjord colour system + Tailwind tokens     | 3 |
| F5.2 | BackgroundAurora (static topo + glow)     | 3 |
| F5.3 | Navbar + Compass/globe logo mark           | 3 |
| F5.4 | Landing hero + gradient headline           | 5 |
| F5.5 | Results page: Timeline + TierTabs + BudgetMeter | 8 |
| F5.6 | RAG "Why Voyage picked this" panel         | 3 |
| F5.7 | SVG MapPreview with pulsing pin            | 3 |
| F5.8 | TravelLoader with facts + jokes + stages   | 3 |
| F5.9 | Microinteractions (hover, layoutId tabs, fades) | 3 |

**User Stories**

**US-5.1 — Travel-aesthetic first impression** · *5 pts*
> *As a visitor landing on the home page, I want the app to feel like a travel brand, not a generic SaaS.*
- Dark teal base with warm rust/ice accents visible everywhere.
- Gradient headline on "rewritten" and "AI companion" words.
- Subtle topographic-map contours under the content.

**US-5.2 — Legible long-form reading** · *3 pts*
> *As a user reading a 7-day itinerary, the body text should not strain my eyes.*
- Warm off-white body colour (`#eaf6f8`) on dark teal; ≥ 4.5:1 contrast.
- Card surfaces use low-blur tinted glass, not pure black.
- Font is Inter variable with slightly relaxed leading for prose.

**US-5.3 — Calm motion, not twitchy** · *3 pts*
> *As a user scrolling fast, animations shouldn't stutter or re-fire endlessly.*
- Page transitions use `AnimatePresence` with `mode="wait"` and `ScrollToTop`.
- Card enter-animations fire once (no `whileInView` replay).
- No perpetual blur-orb loops in the background; single slow-pulsing glow only.

**US-5.4 — Clear plan comparison** · *5 pts*
> *As a planner deciding between tiers, I want a slick switcher that shows me how the plan changes per tier.*
- TierTabs uses Framer Motion `layoutId` so the pill slides between tabs.
- Summary + highlights + days re-render on tier change without a full page redraw.
- BudgetMeter animates its bar width on tier switch.

**US-5.5 — Make the RAG reasoning visible** · *3 pts*
> *As an AI-curious user, I want to see why the AI recommended this, not just what.*
- Right-rail panel lists 4 signal categories (preferences, similar travelers, real-time, grounding).
- Each signal has chips personalised from the trip request (interests, pace, travelers).
- Confidence bar animates to 92%.

**US-5.6 — Waiting feels good** · *3 pts*
> *As a user during the 5-20 s itinerary generation, I want to stay engaged.*
- TravelLoader shows 6 staged progress labels, a sliding dot, rotating facts/jokes every 4.5 s.
- The destination chip updates once parsing resolves it.

**US-5.7 — Navigation without surprise** · *2 pts*
> *As a user, switching pages should never leave me stuck mid-scroll or seeing old content.*
- `ScrollToTop` resets viewport on every route change.
- Old page unmounts cleanly before new one animates in.

**US-5.8 — Distinctive wordmark** · *2 pts*
> *As a brand observer, the Voyage logo should feel made for travel — not a stock compass icon.*
- Globe + N/W/E/S cardinal points in teal→ice gradient.
- Wordmark "Voyage" 22 px bold + subtitle "AI Travel Studio" with proper spacing.

**Epic total: 34 pts**

---

### Epic E6 — Reliability & Error Handling

> **Goal:** When things go wrong, the user sees something useful. When upstream services are silent or malformed, the app refuses to crash or show `NaN`.

**Features**

| ID   | Feature                                     | Pts |
|------|---------------------------------------------|----:|
| F6.1 | `ApiError` layer with Pydantic 422 formatter | 3 |
| F6.2 | Field-level validation on Plan form          | 2 |
| F6.3 | Null/NaN/negative guards on display         | 3 |
| F6.4 | Empty-state cards for missing data           | 2 |
| F6.5 | LLM JSON retry with error feedback           | 2 |
| F6.6 | Backend-side clamp on past/inverted dates    | 2 |

**User Stories**

**US-6.1 — Readable validation errors** · *3 pts*
> *As a user submitting bad input, I want clear errors, not JSON blobs.*
- 422 validation errors are parsed into `"Budget: must be greater than 0"` format.
- 502 LLM errors are prefixed with `"Our AI is unavailable right now."`.
- Network errors say `"Can't reach the Voyage server. Is the backend running on port 8000?"`.

**US-6.2 — No crash on weird data** · *3 pts*
> *As a user viewing a malformed old trip, the page should still render with placeholders.*
- `formatDuration` returns `—` for null/NaN/≤0.
- `formatCost` returns `— USD` on missing, `Free` on 0.
- Missing `days`, empty `plans`, invalid dates all yield informative empty-state cards.

**US-6.3 — Dismissible form errors** · *2 pts*
> *As a user who sees an error, I want to dismiss it and try again.*
- Error banner has an `✕` close button.
- Fixing the input doesn't auto-clear the error, but submitting again does.

**US-6.4 — Safe dates** · *3 pts*
> *As a parser user, the system shouldn't hand me past dates or inverted ranges.*
- Backend `parse_trip_prompt` clamps past dates to `null` before responding.
- Frontend `mergeParsed` shifts past `start_date` forward to today, preserving duration.
- End-before-start is clamped to equal start.

**US-6.5 — Don't double-submit under StrictMode** · *3 pts*
> *As a developer, React 18 StrictMode double-invocation shouldn't fire the pipeline twice.*
- Auto-pipeline guarded by a `useRef` flag that latches on first run.
- Refreshing the page re-triggers intentionally.

**Epic total: 14 pts**

---

### Effort roll-up

Total implemented scope: **~132 story points ≈ 13 focused dev-weeks**. Broken down by area:

- **Frontend UI & UX:** ~55% (E5 + large parts of E1, E3, E4)
- **Backend + LLM:** ~25% (E2 + parts of E1.5–1.7)
- **Integration & reliability:** ~20% (E6 + schema/prompt iteration)

Ongoing iteration (prompt tuning, palette redesigns, fix-its) isn't counted above; treat the number as "what it took to get here" rather than "what it would take to rebuild from scratch."

---

## Architecture

### High-level diagram

```
                            ┌───────────────────────────┐
                            │     Browser (React SPA)   │
                            │  Vite · Tailwind · Framer │
                            └────────────┬──────────────┘
                                         │  HTTPS/JSON
                                         ▼
                            ┌───────────────────────────┐
                            │       FastAPI server      │
                            │  Pydantic schema · CORS   │
                            └─┬─────────────┬────────┬──┘
                              │             │        │
                ┌─────────────┘             │        └─────────────────┐
                ▼                           ▼                          ▼
  ┌────────────────────────┐   ┌──────────────────────────┐  ┌──────────────────┐
  │  Azure OpenAI          │   │  OpenStreetMap Nominatim │  │  SQLite (file)   │
  │  Chat Completions      │   │  (no key required)       │  │  via SQLAlchemy  │
  │  JSON structured output│   │  destination validation  │  │  saved trips     │
  └────────────────────────┘   └──────────────────────────┘  └──────────────────┘

                  External services (deep-links only — no API calls):
                  Google Flights · Rome2Rio · Skyscanner · Booking.com
                  Airbnb · Google Hotels
```

### Request flows

**1. Itinerary generation** (the primary flow)

```
User fills form → POST /api/geocode?q=<destination>       (validate place)
                 ↓ 200 OK with canonical name
                 POST /api/itineraries  { TripRequest }   (generate)
                 ├── FastAPI validates via Pydantic
                 ├── llm.py builds prompt, calls AzureOpenAI
                 │     ├─ tries response_format=json_schema (strict)
                 │     └─ falls back to json_object if unsupported
                 ├── ItineraryResponse.model_validate_json()
                 │     └─ on ValidationError: retry once with the error fed back
                 ├── Persist Trip row (UUID, request_json, response_json)
                 └── 201 Created → { id, itinerary }
User navigates → /results/:id
                 GET /api/itineraries/:id  → full trip record
```

**2. Destination validation**

```
Frontend debounces submit until user clicks Generate
→ GET /api/geocode?q=<destination>
  ├── urllib → nominatim.openstreetmap.org/search
  │   (User-Agent identifies the app per Nominatim policy)
  ├── no results → 404 "We couldn't find …"
  └── top hit → { name, display_name, lat, lon, country }
Frontend caches the verified text so re-submitting same place skips the call.
```

**3. Vendor deep-link click**

Entirely client-side. Each card builds a URL from the trip context and opens it in a new tab — Voyage never proxies third-party booking data.

### Data model

The backend is the source of truth for shapes; the frontend mirrors them in `src/types.ts`. Core Pydantic models (`backend/app/schemas.py`):

| Model | Purpose |
|---|---|
| `TripRequest` | Input: destination, origin (optional), dates, budget/currency, travelers, interests, pace, transport, notes |
| `ItineraryResponse` | LLM output: 3 `PlanOption` tiers + 3 `TravelOption`s + 3 `AccommodationOption`s |
| `PlanOption` | One tier's plan: summary, total cost, highlights, `DayPlan[]` |
| `DayPlan` | Day: date, morning/afternoon/evening `Activity[]`, accommodation, transport notes |
| `Activity` | title, description, estimated_cost, duration_minutes |
| `TravelOption` | label (cheapest/fastest/premium), mode, provider, price, duration |
| `AccommodationOption` | label (cheapest/comfort/luxury), name, type, price/night, total, rating, neighborhood |
| `GeocodeResult` | name, display_name, lat, lon, country, type |
| `Trip` (ORM) | Persisted row: id, user_id, destination, dates, request/response JSON, created_at |

Storage columns `request_json` and `response_json` hold the full Pydantic payloads as text — schema changes stay backward-compatible by adding optional fields with defaults (which is how `origin`, `travel_options`, and `accommodation_options` were added without migrating existing rows).

---

## Functional Requirements

### 1. Trip creation
- **F1.1** User can describe a trip in natural language on the landing page, which navigates them to a structured form with the phrase pre-filled.
- **F1.2** User must provide a destination; all other inputs have sensible defaults (today / +6 days / 2 travelers / $2000 USD / balanced pace).
- **F1.3** Origin (From) is optional. When provided, transport options and vendor links use both endpoints.
- **F1.4** Interests are selected from a preset list of 12 common tags and/or added as free-text.
- **F1.5** Transport preference and pace are selectable (flight/train/car/mixed/any × relaxed/balanced/packed).
- **F1.6** A free-text "Notes" field captures constraints (dietary, accessibility, must-sees).

### 2. Destination validation
- **F2.1** Before calling the expensive LLM step, the destination is validated via the Nominatim geocoding endpoint.
- **F2.2** If not found, submission is blocked with a friendly error and no LLM tokens are spent.
- **F2.3** The canonical place name returned by Nominatim is the value sent to the LLM (e.g. typing "kyoto" → "Kyoto").
- **F2.4** Verification result is cached in React state so typing the same destination twice doesn't re-hit Nominatim.

### 3. AI itinerary generation
- **F3.1** Every generated itinerary contains three tier variants (budget, balanced, luxury) with full day coverage from start_date to end_date inclusive.
- **F3.2** Each day has morning, afternoon, and evening slots with concrete activities (title, description, duration, estimated cost).
- **F3.3** Each plan returns a narrative summary, a highlights list, and a total estimated cost.
- **F3.4** Every itinerary includes three transport options (cheapest, fastest, premium) with mode, provider, price per person, duration, and notes.
- **F3.5** Every itinerary includes three accommodation options (budget, comfort, luxury) with name, type, per-night and total price, rating, and neighborhood.
- **F3.6** The LLM is called with a strict JSON schema response-format; if parsing fails, the error is fed back and the model is retried once.

### 4. Results presentation
- **F4.1** Results page renders a hero header with destination, dates, traveler count, and the active tier's summary.
- **F4.2** A tier-tab pill slides smoothly between Budget / Balanced / Luxury using Framer Motion `layoutId`.
- **F4.3** A budget meter shows the active plan's estimated cost vs. the user's stated budget, flipping colour when over.
- **F4.4** The timeline is a vertical list of expandable day cards with a pulsing spine and first day open by default.
- **F4.5** Transport and accommodation sections render as three-card grids with tier-coloured badges.
- **F4.6** Each transport/accommodation card has a vendor deep-link that opens in a new tab (`target="_blank"` + `rel="noopener noreferrer"`).
- **F4.7** A stylised SVG map shows the destination with a pulsing pin.
- **F4.8** A RAG-reasoning panel ("Why Voyage picked this") narrates the signals that shaped the recommendation and shows a match-confidence bar.

### 5. Vendor integration
- **F5.1** Flight links open Google Flights with origin/destination/dates baked into a text query.
- **F5.2** Multi-modal ground travel links open Rome2Rio between the two cities.
- **F5.3** When no origin is set, flight links fall back to Skyscanner's destination page.
- **F5.4** Hotel links open Booking.com with destination, check-in, check-out, and group size pre-filled.
- **F5.5** Apartment/villa alternates link to Airbnb; hotel/resort/hostel alternates link to Google Hotels.

### 6. Trip library
- **F6.1** Every generated trip is persisted automatically.
- **F6.2** Users can list all saved trips at `/saved`, sorted by creation date (newest first).
- **F6.3** Users can open any saved trip by id and see the original plan (nothing is regenerated).
- **F6.4** Users can delete a saved trip.

### 7. Navigation & UX
- **F7.1** The landing page features a smart input with a shimmering rotating set of example prompts.
- **F7.2** A floating bar of suggestion chips seeds the form with one click.
- **F7.3** Page transitions use Framer Motion `AnimatePresence` with scroll-to-top on every route change.
- **F7.4** The Navbar gains an opaque glass background as the user scrolls on the landing page.

---

## Non-Functional Requirements

### Performance
- **NFR1.1** — Destination validation returns in < 500 ms typical (Nominatim public server).
- **NFR1.2** — Itinerary generation depends on the Azure OpenAI deployment; typical latency 5–20 s for GPT-4o-mini. The frontend shows a typing-dots animation and disables the submit button to communicate progress.
- **NFR1.3** — React bundles via Vite with tree-shaken imports; production build is ~150 KB gzipped JS + ~20 KB CSS.
- **NFR1.4** — Page transitions and microinteractions use GPU-accelerated transforms (`opacity`, `translateY`, `scale`) only.

### Reliability & error handling
- **NFR2.1** — All API responses are parsed through a shared `ApiError` layer (`frontend/src/api.ts`) that turns Pydantic 422 errors into readable `"Budget: must be greater than 0"` messages, and network failures into `"Can't reach the Voyage server…"`.
- **NFR2.2** — Destination validation pre-empts expensive LLM calls that would fail for imaginary places.
- **NFR2.3** — LLM JSON parse failures trigger an automatic retry with the validation error fed back to the model.
- **NFR2.4** — Display components defend against `null`/`NaN`/negative numbers in every field received from the LLM (duration, cost, rating, day number, dates) and fall back to `—` or empty states rather than crashing.
- **NFR2.5** — Schema evolution is additive: every new field has a default so old saved trips continue to load after a deploy.

### Security
- **NFR3.1** — Secrets (Azure endpoint + API key) live in `backend/.env` which is loaded via `pydantic-settings`; `.env` is never committed (only `.env.example` ships).
- **NFR3.2** — CORS is allowlist-based; only the configured frontend origin is allowed by default.
- **NFR3.3** — External deep-links set `rel="noopener noreferrer"` so linked pages can't access `window.opener`.
- **NFR3.4** — Inputs are length-bounded at the Pydantic layer (`max_length` on destination/origin/currency, `ge/le` on travelers, `gt=0` on budget) to prevent abuse of the LLM quota.
- **NFR3.5** — No third-party API keys are required by the client; every outbound request from the backend is to endpoints that don't authenticate by key (Nominatim + Azure OpenAI which is keyed server-side).

### Usability & UX
- **NFR4.1** — Every form field has inline guidance; invalid inputs produce a single focused error banner (dismissible) with an explanation.
- **NFR4.2** — Dark-theme aware, with explicit `<option>` styling so native dropdowns are readable (a browser-default landmine).
- **NFR4.3** — Keyboard shortcut hints (`⏎`, `⌘↵`) are visible where relevant.
- **NFR4.4** — Scroll position resets on every route change.
- **NFR4.5** — Loading states for both LLM calls and geocoding are visually distinct from success/error.

### Accessibility
- **NFR5.1** — Semantic HTML landmarks (`<header>`, `<main>`, `<section>`, `<aside>`, `role="alert"` on errors).
- **NFR5.2** — Icon-only buttons have `aria-label` attributes (delete, dismiss, plan submit).
- **NFR5.3** — Focus states use visible ring (`focus-visible:ring-2`).
- **NFR5.4** — Colour contrast against the ink-950 base meets WCAG AA for body text.

### Maintainability
- **NFR6.1** — Strict TypeScript with `noUnusedLocals` / `noUnusedParameters` on.
- **NFR6.2** — Component-per-file, co-located CSS via Tailwind utility classes; no global style sprawl.
- **NFR6.3** — Backend layers separated: `config` → `db` → `models` → `schemas` → `llm` → `routes` → `main`.
- **NFR6.4** — Each vendor deep-link builder lives in one file (`frontend/src/lib/vendorLinks.ts`) so adding/replacing a vendor touches one place.
- **NFR6.5** — Schema definitions are the source of truth for both validation (Pydantic) and the LLM response format (`ItineraryResponse.model_json_schema()`).

### Scalability
- **NFR7.1** — SQLite is used for local/demo use; swapping to PostgreSQL is a one-line change (`DATABASE_URL`).
- **NFR7.2** — The API is stateless (aside from the DB connection) and horizontally scalable behind any reverse proxy.
- **NFR7.3** — Azure OpenAI calls are per-request; no queuing is needed below ~50 QPS against a typical S0 deployment.
- **NFR7.4** — Nominatim public server caps at ~1 req/s per IP. For production this should be replaced with a self-hosted Nominatim or a commercial geocoder (e.g. Mapbox, Google).

### Observability
- **NFR8.1** — FastAPI logs go to stdout; `logging.getLogger(__name__)` throughout.
- **NFR8.2** — LLM fallbacks (json_schema → json_object) and validation retries are logged at WARNING.
- **NFR8.3** — Axure OpenAI errors are caught explicitly and returned as HTTP 502 with a leading `"Our AI is unavailable right now."` prefix so the frontend can surface a human message.

---

## Tech Stack

### Frontend
| Layer | Choice | Why |
|---|---|---|
| Framework | React 18 + TypeScript | Broad ecosystem, strict typing |
| Build | Vite 5 | Fast HMR, modern ESM |
| Styling | Tailwind CSS v3 | JIT utilities, no style-file sprawl |
| Animation | Framer Motion 11 | Layout animations, `AnimatePresence`, `layoutId` |
| Icons | Lucide React | Clean, consistent, tree-shakeable |
| Routing | React Router v6 | Nested routes + animated transitions |
| Font | Inter (variable) | Modern, optimised for screens |

### Backend
| Layer | Choice | Why |
|---|---|---|
| Framework | FastAPI | Async, typed, auto-OpenAPI |
| Validation | Pydantic v2 | Shared contract with the LLM schema |
| ORM | SQLAlchemy 2.0 | Typed ORM, easy PG migration |
| DB | SQLite | Zero-config dev; swap for PG in prod |
| LLM | `openai` Python SDK → Azure OpenAI | Official SDK, supports `AzureOpenAI` |
| Geocoding | `urllib` → Nominatim | No key, no extra dep |

### External (deep-link only)
Google Flights · Rome2Rio · Skyscanner · Booking.com · Airbnb · Google Hotels

---

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- Azure OpenAI resource with a chat-capable deployment (`gpt-4o-mini`, `gpt-4o`, etc.)

### 1. Backend

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.venv\Scripts\Activate.ps1
# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env     # fill in AZURE_OPENAI_* values

uvicorn app.main:app --reload --port 8000
```

- Swagger UI: http://localhost:8000/docs
- Health: http://localhost:8000/api/health

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

---

## API Reference

| Method | Path | Purpose |
|---|---|---|
| `GET`  | `/api/health` | Liveness probe |
| `GET`  | `/api/geocode?q=<place>` | Validate destination via Nominatim |
| `POST` | `/api/itineraries` | Generate & save a new itinerary |
| `GET`  | `/api/itineraries` | List saved trips (summary) |
| `GET`  | `/api/itineraries/{id}` | Fetch one saved trip in full |
| `DELETE` | `/api/itineraries/{id}` | Delete a saved trip |

Sample `POST /api/itineraries` body:

```json
{
  "destination": "Kyoto",
  "origin": "Mumbai",
  "start_date": "2026-05-01",
  "end_date": "2026-05-06",
  "budget": 3000,
  "currency": "USD",
  "travelers": 2,
  "transport": "flight",
  "interests": ["food", "history", "nature"],
  "pace": "balanced",
  "notes": "Prefer boutique stays near Gion."
}
```

---

## Project Structure

```
AI trip planner/
├── README.md
├── backend/
│   ├── .env.example              # Azure OpenAI secrets template
│   ├── requirements.txt
│   └── app/
│       ├── main.py               # FastAPI app, CORS, routers, lifespan
│       ├── config.py             # pydantic-settings env loader
│       ├── db.py                 # SQLAlchemy engine + session + init
│       ├── models.py             # ORM: Trip
│       ├── schemas.py            # Pydantic models (source of truth)
│       ├── llm.py                # Azure OpenAI client + prompt + retry
│       └── routes/
│           ├── itineraries.py    # CRUD for trips
│           └── geocode.py        # Destination validation via Nominatim
└── frontend/
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── vite.config.ts
    ├── tsconfig.json
    └── src/
        ├── main.tsx              # React entry
        ├── App.tsx               # Routes + page transitions
        ├── index.css             # Tailwind base + design tokens
        ├── types.ts              # TS mirrors of backend schemas
        ├── api.ts                # Fetch wrappers + ApiError parsing
        ├── lib/
        │   └── vendorLinks.ts    # Google Flights / Rome2Rio / Booking / Airbnb …
        ├── components/
        │   ├── Logo.tsx                 # Animated compass mark
        │   ├── Navbar.tsx               # Scroll-reactive glass bar
        │   ├── BackgroundAurora.tsx     # Drifting gradient orbs
        │   ├── ScrollToTop.tsx
        │   ├── SmartInput.tsx           # Hero input w/ rotating prompts
        │   ├── Suggestions.tsx
        │   ├── ChatBubble.tsx
        │   ├── TierTabs.tsx             # Sliding layoutId pill
        │   ├── BudgetMeter.tsx
        │   ├── DayCard.tsx              # Expandable day with timeline bullet
        │   ├── ActivityCard.tsx
        │   ├── TravelOptions.tsx        # Cheapest/Fastest/Premium transport
        │   ├── AccommodationOptions.tsx # Budget/Comfort/Luxury stays
        │   ├── MapPreview.tsx           # SVG destination map
        │   └── RAGExplain.tsx           # "Why Voyage picked this"
        └── pages/
            ├── Landing.tsx       # Hero + smart input + suggestions
            ├── Plan.tsx          # Chat-bubble form + live preview
            ├── Results.tsx       # Timeline + tiers + options + RAG
            └── SavedTrips.tsx    # Glass-card library
```

---

## Design Decisions & Trade-offs

- **AI-first UX, not form-first.** The landing page is a natural-language input with rotating AI prompts; the structured form on `/plan` is presented as a conversation with Voyage ("Where?", "When?", "Budget?"). This makes the product feel like a companion rather than a wizard.
- **Schema-driven LLM output.** `ItineraryResponse.model_json_schema()` is handed directly to Azure OpenAI as the `json_schema` response format, which eliminates most "LLM returned non-JSON" bugs and keeps the TS, Pydantic, and LLM contracts in lockstep.
- **AI-estimated prices with real deep-links.** We don't have paid GDS/hotel-API access, so prices come from the LLM — but the CTAs open vendor searches pre-filled with the user's trip parameters. This gives users something actionable (a real search page) without pretending to have live inventory.
- **Nominatim over a commercial geocoder.** Free, no key, good enough for validation. For production, swap to Mapbox or Google Places.
- **Stylised SVG map instead of Leaflet/Mapbox.** A real interactive map needs tile licensing + geocoding; a one-pin SVG + route curve conveys "this is on the map" visually without that overhead. The Nominatim lat/lon is already fetched and could drive a real map in a follow-up.
- **Three tiers for everything.** Mirroring the tier structure (budget/balanced/luxury) between itineraries, transport, and accommodation keeps the mental model simple and makes the UI uniform.

---

## Known Limitations

- **Prices are AI-estimated**, not live. Treat them as ballparks.
- **Nominatim rate limit** (~1 req/s) makes this unsuitable for high-traffic production as-is.
- **No authentication.** The `Trip.user_id` column defaults to `"local"` and every user sees every saved trip. The column is there for a future auth integration.
- **No map drill-down.** The SVG map is decorative; there's no pan/zoom.
- **LLM latency is visible** — 5–20 s per generation is normal. Streaming the response token-by-token would improve perceived performance.
- **Trip length capped at 30 days** client-side to keep LLM responses bounded.
- **English-only prompts.** The model replies in any language you ask, but the UI copy is English.

---

## Future Work

- Token-streaming of LLM output for progressive rendering
- Real user auth (OAuth / passkeys) and per-user saved libraries
- Swap SQLite → PostgreSQL + migrations (Alembic)
- Replace Nominatim with a commercial geocoder in production
- Pull in real flight/hotel pricing via Amadeus, Skyscanner or Booking.com affiliate APIs
- Map drill-down (Leaflet + OSM, or Mapbox) with pins on each activity
- PDF / shareable-link export of an itinerary
- Drag-and-drop itinerary editing and re-generation of a single day
- Localisation of UI copy
