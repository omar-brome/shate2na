# Shate2na (شاطئنا) — Product Spec

Mobile-first full-stack beach guide web app for Lebanon.
Tagline: "Your guide to Lebanese beaches" / "دليلك للشواطئ اللبنانية"

## Tech Stack
- **Frontend:** React + TypeScript + Tailwind CSS (Vite)
- **Backend:** FastAPI (Python)
- **Database:** SQLAlchemy ORM + Alembic migrations (PostgreSQL in prod, SQLite for local dev — see CONTRACT.md)
- **Maps:** Leaflet.js with OpenStreetMap (free, no API key needed)
- **No authentication** — reviews submitted anonymously with a display name
- **Language:** Bilingual Arabic + English, user can toggle between the two

## App Overview
Shate2na is a mobile-first community-driven beach guide for Lebanon.
Users can browse Lebanese beaches, view ratings and amenities, check
crowd levels and cleanliness scores, and submit their own reviews.

## Core Features
1. **Beach listing** — browse all Lebanese beaches as cards or on a map
2. **Beach detail page** — full info, amenities, ratings, reviews, crowd level
3. **Submit a review** — rate, describe experience, report crowd and cleanliness
4. **Interactive map** — all beaches pinned, tap a pin to open beach detail
5. **Search & filter** — filter by region, amenities, rating, cleanliness
6. **Bilingual UI** — full Arabic/English toggle, RTL support for Arabic

## Database Schema

### beaches
- id (UUID, primary key)
- name_en (string), name_ar (string)
- region (enum: north | mount_lebanon | beirut | south)
- description_en (text), description_ar (text)
- latitude (float), longitude (float)
- cover_image_url (string)
- entrance_fee (enum: free | paid | unknown)
- is_public (boolean)
- created_at (timestamp)

### amenities
- id (UUID, primary key)
- beach_id (UUID, FK → beaches)
- has_parking, has_showers, has_toilets, has_restaurants, has_cafes,
  has_sun_beds, has_water_sports, has_lifeguard, is_pet_friendly,
  is_family_friendly (all boolean)

### reviews
- id (UUID, primary key)
- beach_id (UUID, FK → beaches)
- display_name (string) — anonymous display name
- overall_rating (float, 1-5)
- cleanliness_score (integer, 1-5)
- crowd_level (enum: empty | quiet | moderate | busy | packed)
- water_quality (integer, 1-5)
- comment_en (text, optional), comment_ar (text, optional)
- visit_date (date)
- created_at (timestamp)

### beach_stats (computed, recalculated after each review insert)
- beach_id (UUID, FK → beaches)
- avg_overall_rating (float), avg_cleanliness_score (float), avg_water_quality (float)
- most_common_crowd_level (string)
- total_reviews (integer)
- last_updated (timestamp)

## Backend Endpoints

### Beaches
- `GET /api/beaches` — list all beaches with filters:
  `?region=south`, `?min_rating=3`, `?entrance_fee=free`,
  `?amenity=has_parking` (repeatable), `?search=query`, `?sort=rating|name`
- `GET /api/beaches/{id}` — full beach detail with amenities and stats
- `GET /api/beaches/map` — all beaches with just id, names, lat, lng, avg_rating for map pins

### Reviews
- `GET /api/reviews/{beach_id}` — reviews for a beach, newest first, paginated (10/page)
- `POST /api/reviews` — submit a new review, recalculates beach_stats after insert

### Amenities
- `GET /api/amenities/{beach_id}` — amenities for a beach

## Seed Data
Seed at least 20 real Lebanese beaches across all regions, including:
- **North:** Palm Islands (جزر النخيل، Tripoli), Chekka Beach, Batroun Public Beach, Anfeh Beach
- **Mount Lebanon:** Jiyeh Beach, Damour Beach, Khalde Beach
- **Beirut:** Ramlet el Bayda (رملة البيضا — only free public beach in Beirut), Dalieh of Raouche
- **South:** Tyre Public Beach (صور، UNESCO protected), Rmeileh Beach, Naqoura Beach, Saida Corniche Beach

For each beach include: both language names, coordinates, region,
description in both languages, entrance fee, is_public flag.
Also seed sample reviews so stats/featured carousel have data.

## Frontend Pages

### Home (/)
- Full screen hero with wave animation and app name in Arabic + English
- "Explore Beaches" CTA button and "Open Map" button
- Quick stats: total beaches, total reviews, regions covered
- Featured beaches carousel (top rated)
- Language toggle in top right corner

### Beach List (/beaches)
- Sticky top search bar
- Filter button opens bottom drawer with: region selector, entrance fee toggle
  (Free / Paid / All), minimum rating slider, amenity checkboxes
- Beach cards in single-column mobile layout showing: cover photo, beach name
  (selected language), region badge, star rating + review count, crowd level
  indicator (colored dot + label), cleanliness bar, top 3 amenity icons,
  entrance fee badge (Free / Paid)

### Beach Detail (/beaches/:id)
- Full width cover photo with back button overlay
- Beach name in large type (Arabic or English based on toggle)
- Region + entrance fee badges
- Rating summary: overall stars, cleanliness bar, water quality bar, crowd level
- Amenities grid — icon + label for each available amenity
- Small embedded Leaflet map showing beach location
- "Write a Review" floating action button (bottom right)
- Reviews section — review cards: display name + visit date, star rating,
  crowd level + cleanliness scores, comment text, water quality badge

### Map View (/map)
- Full screen Leaflet map centered on Lebanon
- Custom colored pins per region
- Tap a pin → bottom sheet slides up: beach name, rating, crowd level, "View Beach" button
- Cluster pins when zoomed out
- Floating filter button top right

### Submit Review (/beaches/:id/review)
- Beach name at top as context
- Display name input (required), visit date picker
- Overall rating — large tappable stars
- Cleanliness score — 5 tappable icons (trash to sparkle)
- Water quality — 5 tappable wave icons
- Crowd level — 5 tappable buttons (Empty/Quiet/Moderate/Busy/Packed), green→red
- Comment text area — optional, placeholder in both languages
- Submit button — full width, prominent
- Success screen after submit with confetti animation and "Back to Beach" button

## Bilingual System (i18n)
Translation files for ALL UI strings (en.ts / ar.ts), e.g.:
- en: app_name "Shate2na", tagline "Your guide to Lebanese beaches",
  crowd_levels { empty: "Empty", quiet: "Quiet", moderate: "Moderate", busy: "Busy", packed: "Packed" },
  regions { north: "North Lebanon", mount_lebanon: "Mount Lebanon", beirut: "Beirut", south: "South Lebanon" }
- ar: app_name "شاطئنا", tagline "دليلك للشواطئ اللبنانية",
  crowd_levels { empty: "فاضي", quiet: "هادي", moderate: "متوسط", busy: "مزحوم", packed: "ممتلئ" },
  regions { north: "شمال لبنان", mount_lebanon: "جبل لبنان", beirut: "بيروت", south: "جنوب لبنان" }

Switch between LTR and RTL layout when language toggles.

## Mobile-First UI Rules
- All tap targets minimum 44px height
- Bottom navigation bar with 3 tabs: 🏖 Beaches (list), 🗺 Map, ⭐ Top Rated
- No hover-dependent interactions
- Bottom sheets instead of modals
- Floating action button for primary actions
- Safe area insets for notched phones
- Pull to refresh on beach list
- Smooth page transitions

## Design
- Primary: Mediterranean blue #0077B6 · Secondary: Sandy beige #F4E1C1
- Accent: Sunset orange #F77F00 (CTAs) · Success/clean: Seafoam green #52B788
- Crowd busy: Coral red #E63946
- Font: Inter for English, Noto Sans Arabic for Arabic
- Wave SVG decorative elements throughout
- Beach photography as primary visual language

## Additional Requirements
- CORS configured for localhost:5173 ↔ localhost:8000
- Pagination on reviews (10 per page, load more button)
- Input validation on review submission (no empty required fields)
- Optimistic UI on review submit
- Error states with retry on all API calls
- Loading skeletons on beach cards and detail page
- `.env.example`, `README.md` with full setup instructions

## Deliverables
1. Fully working FastAPI backend with all endpoints
2. Fully working React frontend with all pages
3. Seeded database with 20+ real Lebanese beaches
4. Alembic migrations
5. `.env.example`
6. `README.md` with setup and run instructions
