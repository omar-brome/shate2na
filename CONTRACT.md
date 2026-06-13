# Shate2na — Build Contract

Binding technical decisions for ALL build agents. When SPEC.md is ambiguous, this file wins.
Project root: `C:/Users/USER/Claude/Shta2na` (this directory IS the app root — do NOT create a nested `shate2na/` folder).

```
<root>/
├── backend/          # FastAPI app — run from inside this dir
├── frontend/         # Vite React app
├── SPEC.md
├── CONTRACT.md
└── README.md
```

---

## 1. Backend

### Runtime & deps (`backend/requirements.txt`)
Python 3.14 is the local interpreter — pin accordingly:
```
fastapi>=0.115
uvicorn[standard]>=0.30
sqlalchemy>=2.0.36
alembic>=1.13
pydantic>=2.12
python-dotenv>=1.0
```
Postgres driver is OPTIONAL and documented in README (`pip install "psycopg[binary]"`,
URL scheme `postgresql+psycopg://...`). Do NOT put psycopg2-binary in requirements.txt
(no reliable cp314 wheels).

### Database
- `DATABASE_URL` env var, loaded with python-dotenv. **Default: `sqlite:///./shate2na.db`** so the app runs with zero setup. `.env.example` shows both SQLite and Postgres URLs.
- SQLAlchemy 2.0 declarative style (`DeclarativeBase`, `Mapped`, `mapped_column`).
- UUID PKs: `sqlalchemy.Uuid` type with `default=uuid.uuid4` (portable across SQLite/Postgres).
- Enums: Python `str, enum.Enum` classes + `sqlalchemy.Enum(..., native_enum=False, values_callable=lambda e: [m.value for m in e])` so the DB stores lowercase values (`north`, not `NORTH`).
- For SQLite, engine needs `connect_args={"check_same_thread": False}` (only when URL starts with sqlite).
- `models/database.py` exports: `Base`, `engine`, `SessionLocal`, `get_db` (FastAPI dependency), enum classes `Region`, `EntranceFee`, `CrowdLevel`, and models `Beach`, `Amenity`, `Review`, `BeachStats`.
- Relationships: `Beach.amenities` (one-to-one, uselist=False), `Beach.reviews` (one-to-many, cascade delete), `Beach.stats` (one-to-one, uselist=False).

### Module layout & imports
The backend is run **from inside `backend/`** (`uvicorn main:app --reload --port 8000`), so use top-level absolute imports: `from models.database import ...`, `from routers import beaches, reviews, amenities`, `from schemas.models import ...`. Include `__init__.py` in `models/`, `schemas/`, `routers/`, `seed/`.

### main.py
- FastAPI app, title "Shate2na API".
- CORS middleware: `allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"]`, allow all methods/headers.
- Includes the three routers. `GET /` returns `{"app": "Shate2na API", "docs": "/docs"}`.
- On startup, call `Base.metadata.create_all(bind=engine)` (idempotent; Alembic is the canonical migration path for Postgres, create_all keeps SQLite dev frictionless).

### Pydantic schemas (`schemas/models.py`) — Pydantic v2, `model_config = ConfigDict(from_attributes=True)`
- `AmenitiesOut`: the 10 boolean fields (no id/beach_id needed, but harmless to include).
- `BeachStatsOut`: `avg_overall_rating: float | None`, `avg_cleanliness_score: float | None`, `avg_water_quality: float | None`, `most_common_crowd_level: str | None`, `total_reviews: int`.
- `BeachOut`: id (UUID), name_en, name_ar, region, description_en, description_ar, latitude, longitude, cover_image_url, entrance_fee, is_public, created_at, **`stats: BeachStatsOut`** (never null — synthesize `total_reviews=0` defaults if no row), **`amenities: AmenitiesOut | None`**.
- `MapPin`: id, name_en, name_ar, region, latitude, longitude, `avg_rating: float | None`, `total_reviews: int`.
- `ReviewOut`: id, beach_id, display_name, overall_rating, cleanliness_score, crowd_level, water_quality, comment_en (None ok), comment_ar (None ok), visit_date (date), created_at.
- `ReviewCreate`: beach_id (UUID), `display_name: str` (min_length=2, max_length=40, stripped), `overall_rating: float` (ge=1, le=5), `cleanliness_score: int` (ge=1, le=5), `crowd_level: CrowdLevel`, `water_quality: int` (ge=1, le=5), `comment_en: str | None = None`, `comment_ar: str | None = None`, `visit_date: date`.
- `ReviewPage`: `items: list[ReviewOut]`, `total: int`, `page: int`, `page_size: int`, `has_more: bool`.

### Endpoints (exact)
| Method/Path | Behavior |
|---|---|
| `GET /api/beaches` | Query params: `region` (enum), `min_rating` (float — filter on stats.avg_overall_rating, excludes unreviewed when set), `entrance_fee` (`free`/`paid`), `amenity` (REPEATABLE, e.g. `?amenity=has_parking&amenity=has_showers`, each must be true; validate against the 10 known field names → 422 otherwise), `search` (case-insensitive substring on name_en OR name_ar), `sort` (`name` default = name_en asc; `rating` = avg rating desc, nulls last, then total_reviews desc). Returns `list[BeachOut]`. |
| `GET /api/beaches/map` | **Declared BEFORE `/api/beaches/{beach_id}`** (route order matters). Returns `list[MapPin]`. |
| `GET /api/beaches/{beach_id}` | `BeachOut` or 404 `{"detail": "Beach not found"}`. |
| `GET /api/reviews/{beach_id}` | Params `page: int = 1` (ge=1), `page_size: int = 10` (ge=1, le=50). Newest first (created_at desc). Returns `ReviewPage`. 404 if beach missing. |
| `POST /api/reviews` | Body `ReviewCreate`. 404 if beach missing. Inserts review, then **recalculates that beach's BeachStats row in the same transaction** (helper `recalc_beach_stats(db, beach_id)` in `routers/reviews.py`: averages rounded to 2 decimals, most common crowd level = mode of review crowd_levels, ties broken by busier level). Returns `ReviewOut`, status 201. |
| `GET /api/amenities/{beach_id}` | `AmenitiesOut` or 404. |

### Alembic
- `backend/alembic.ini` (sqlalchemy.url left blank — env.py injects from DATABASE_URL).
- `backend/alembic/env.py`: insert backend dir into sys.path, import `Base` from models.database, read DATABASE_URL via dotenv/os.environ with the same sqlite default, set `target_metadata = Base.metadata`.
- One hand-written initial migration `backend/alembic/versions/0001_initial.py` (revision `"0001"`, down_revision None) creating all 4 tables with the same columns/types as the models. Include `backend/alembic/script.py.mako`.

### Seed (`backend/seed/beaches_seed.py`)
- Run as `python -m seed.beaches_seed` from `backend/`. Calls `Base.metadata.create_all(engine)` first, **idempotent**: if beaches already exist, print a message and exit without duplicating.
- ≥20 real Lebanese beaches (all 4 regions, including every beach named in SPEC.md) with real approximate coordinates, bilingual names + 2–3 sentence bilingual descriptions, entrance_fee, is_public, plausible amenity rows for each.
- `cover_image_url`: `https://picsum.photos/seed/<beach-slug>/800/500`.
- Also seed 2–5 sample reviews for at least 12 beaches (varied ratings 3–5, varied crowd levels, Lebanese display names, short bilingual comments, visit dates in summer 2025/spring 2026), then compute and insert a BeachStats row for EVERY beach (zeros/None for unreviewed).

---

## 2. Frontend

### Stack (`frontend/package.json`)
```jsonc
dependencies: react ^18.3.1, react-dom ^18.3.1, react-router-dom ^6.26.0,
              leaflet ^1.9.4, leaflet.markercluster ^1.5.3, canvas-confetti ^1.9.3
devDependencies: vite ^5.4.0, @vitejs/plugin-react ^4.3.1, typescript ~5.5.4,
              tailwindcss ^3.4.10, postcss ^8.4.41, autoprefixer ^10.4.20,
              @types/react, @types/react-dom, @types/leaflet ^1.9.12,
              @types/leaflet.markercluster ^1.5.4, @types/canvas-confetti ^1.6.4
scripts: dev = "vite", build = "tsc --noEmit && vite build", preview = "vite preview"
```
- **NO react-leaflet.** All maps use plain Leaflet via `useRef` + `useEffect` in `components/BeachMap.tsx`.
- ONE `tsconfig.json`, include only `["src"]`: `"target": "ES2020"`, `"lib": ["ES2020","DOM","DOM.Iterable"]`, `"module": "ESNext"`, `"moduleResolution": "bundler"`, `"jsx": "react-jsx"`, `"strict": true`, `"noEmit": true`, `"skipLibCheck": true`, `"isolatedModules": true`, `"types": ["vite/client"]`. Keep `vite.config.ts` minimal (defineConfig + react plugin only) — it is not type-checked.
- `index.html`: `<div id="root">`, Google Fonts link for **Inter** and **Noto Sans Arabic**, `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, title "Shate2na · شاطئنا".
- `frontend/.env.example`: `VITE_API_URL=http://localhost:8000`.

### Routes (`src/App.tsx`)
| Path | Page |
|---|---|
| `/` | Home |
| `/beaches` | BeachList |
| `/top` | BeachList with prop `topRated` (sorted by rating, "Top Rated" header) |
| `/beaches/:id` | BeachDetail |
| `/beaches/:id/review` | SubmitReview |
| `/map` | MapView |

App.tsx wraps everything in `<LanguageProvider>` + `<BrowserRouter>`; `<Navbar />` (bottom nav) renders on all routes EXCEPT it should not cover the map controls — keep it always visible, pages add `pb-20` padding. Navbar tabs: Beaches → `/beaches`, Map → `/map`, Top Rated → `/top`. Home is reachable via the app logo/name in pages or browser back.

### Types (`src/types/index.ts`) — exact shapes
```ts
export type Region = 'north' | 'mount_lebanon' | 'beirut' | 'south';
export type EntranceFee = 'free' | 'paid' | 'unknown';
export type CrowdLevel = 'empty' | 'quiet' | 'moderate' | 'busy' | 'packed';

export interface Amenities {
  has_parking: boolean; has_showers: boolean; has_toilets: boolean;
  has_restaurants: boolean; has_cafes: boolean; has_sun_beds: boolean;
  has_water_sports: boolean; has_lifeguard: boolean;
  is_pet_friendly: boolean; is_family_friendly: boolean;
}
export interface BeachStats {
  avg_overall_rating: number | null; avg_cleanliness_score: number | null;
  avg_water_quality: number | null; most_common_crowd_level: CrowdLevel | null;
  total_reviews: number;
}
export interface Beach {
  id: string; name_en: string; name_ar: string; region: Region;
  description_en: string; description_ar: string;
  latitude: number; longitude: number; cover_image_url: string;
  entrance_fee: EntranceFee; is_public: boolean; created_at: string;
  stats: BeachStats; amenities: Amenities | null;
}
export interface MapPin {
  id: string; name_en: string; name_ar: string; region: Region;
  latitude: number; longitude: number; avg_rating: number | null; total_reviews: number;
}
export interface Review {
  id: string; beach_id: string; display_name: string; overall_rating: number;
  cleanliness_score: number; crowd_level: CrowdLevel; water_quality: number;
  comment_en: string | null; comment_ar: string | null;
  visit_date: string; created_at: string;
}
export interface ReviewCreate {
  beach_id: string; display_name: string; overall_rating: number;
  cleanliness_score: number; crowd_level: CrowdLevel; water_quality: number;
  comment_en?: string | null; comment_ar?: string | null; visit_date: string;
}
export interface ReviewPage {
  items: Review[]; total: number; page: number; page_size: number; has_more: boolean;
}
export interface BeachFilters {
  region: Region | null; entrance_fee: 'free' | 'paid' | null;
  min_rating: number;            // 0 = no filter
  amenities: (keyof Amenities)[];
  search: string;
}
export const AMENITY_KEYS: (keyof Amenities)[] = [/* all 10, stable order */];
export const CROWD_LEVELS: CrowdLevel[] = ['empty','quiet','moderate','busy','packed'];
export const CROWD_COLORS: Record<CrowdLevel, string> = {
  empty: '#52B788', quiet: '#8AC926', moderate: '#F2C14E', busy: '#F77F00', packed: '#E63946',
};
export const REGION_COLORS: Record<Region, string> = {
  north: '#0077B6', mount_lebanon: '#52B788', beirut: '#F77F00', south: '#9B5DE5',
};
```

### Language system (`src/hooks/useLanguage.tsx` — .tsx because the provider renders JSX)
- `LanguageProvider` + `useLanguage()` returning `{ lang: 'en'|'ar', dir: 'ltr'|'rtl', toggle(): void, t(path: string): string, pick(en: string, ar: string): string }`.
- `t('crowd_levels.empty')` resolves dot-paths in the active dict; falls back to the English dict, then to the raw key.
- Persists to `localStorage('shate2na-lang')`; on change sets `document.documentElement.dir` and `.lang`.
- `pick` chooses between an en/ar value pair (used for beach names/descriptions/comments).

### i18n dictionaries (`src/i18n/en.ts`, `src/i18n/ar.ts`, `src/i18n/index.ts`)
Both files export the SAME key tree (ar mirrors en exactly). Required keys:
- top-level: `app_name`, `tagline`, `explore_beaches`, `open_map`, `write_review`
- `crowd_levels.{empty,quiet,moderate,busy,packed}` (Arabic per SPEC.md)
- `regions.{north,mount_lebanon,beirut,south}`
- `amenities.{parking,showers,toilets,restaurants,cafes,sun_beds,water_sports,lifeguard,pet_friendly,family_friendly}`
- `nav.{beaches,map,top_rated}`
- `home.{stats_beaches,stats_reviews,stats_regions,featured}`
- `list.{search_placeholder,filters,region,all_regions,entrance_fee,all,free,paid,min_rating,amenities_label,apply,clear,no_results,title,top_rated_title}`
- `detail.{about,amenities,location,reviews,no_reviews,cleanliness,water_quality,crowd_level,free,paid,unknown,public,private,load_more,reviews_count}`
- `review.{title,display_name,display_name_placeholder,visit_date,overall_rating,cleanliness,water_quality,crowd_level,comment,comment_placeholder,submit,submitting,success_title,success_message,back_to_beach,error_name_required,error_rating_required,error_failed}`
- `common.{loading,error,retry,back,view_beach}`
Agents may ADD keys but must add them to BOTH files.

### API client (`src/hooks/useAPI.ts`)
- `const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'`.
- `apiFetch<T>(path, init?)`: fetch JSON, throw `Error` with readable message on !ok.
- `api` object: `getBeaches(filters?: Partial<BeachFilters> & { sort?: 'rating'|'name' }): Promise<Beach[]>` (builds query string, repeats `amenity` param), `getBeach(id): Promise<Beach>`, `getMapPins(): Promise<MapPin[]>`, `getReviews(beachId, page = 1): Promise<ReviewPage>`, `getAmenities(beachId): Promise<Amenities>`, `postReview(payload: ReviewCreate): Promise<Review>`.
- `useFetch<T>(fetcher: () => Promise<T>, deps: unknown[])` → `{ data: T | null, loading: boolean, error: string | null, retry(): void }`. Handles unmount safely.

### Component props (owners must export these exact signatures)
| Component | Props |
|---|---|
| `RatingStars` | `{ value: number; size?: 'sm'|'md'|'lg'; interactive?: boolean; onChange?: (v: number) => void }` |
| `AmenityBadge` | `{ amenityKey: keyof Amenities; compact?: boolean }` (icon + translated label; compact = icon only) |
| `CrowdIndicator` | `{ level: CrowdLevel | null; showLabel?: boolean }` (colored dot + label; null → renders nothing) |
| `CleanlinessBar` | `{ score: number | null; label?: string }` (0–5 → % width bar, seafoam→coral by score) |
| `BeachCard` | `{ beach: Beach }` (links to `/beaches/{id}`; img `onError` → gradient fallback div) |
| `ReviewCard` | `{ review: Review }` |
| `FilterDrawer` | `{ open: boolean; onClose: () => void; filters: BeachFilters; onApply: (f: BeachFilters) => void }` (bottom sheet, backdrop, slide-up animation) |
| `Navbar` | `{}` (fixed bottom, 3 tabs, active state via `useLocation`, safe-area padding) |
| `LanguageToggle` | `{ className?: string }` (44px tap target, shows "ع" when en, "EN" when ar) |
| `BeachMap` | `{ center: [number, number]; zoom?: number; pins?: MapPin[]; height?: string; cluster?: boolean; onPinClick?: (pin: MapPin) => void }` (plain Leaflet; circle/colored markers via `L.divIcon` colored by `REGION_COLORS`; cluster via leaflet.markercluster when `cluster`) |
| `SkeletonCard`, `SkeletonDetail` | `{}` (pulse placeholders, in `components/Skeletons.tsx`) |

Leaflet CSS: import `'leaflet/dist/leaflet.css'` and `'leaflet.markercluster/dist/MarkerCluster.css'` + `'MarkerCluster.Default.css'` inside BeachMap.tsx.

### Design tokens (`tailwind.config.js`)
```js
theme.extend.colors: { med: '#0077B6', 'med-dark': '#01577f', sand: '#F4E1C1',
                       sunset: '#F77F00', seafoam: '#52B788', coral: '#E63946' }
theme.extend.fontFamily: { sans: ['Inter', 'Noto Sans Arabic', 'system-ui', 'sans-serif'] }
content: ['./index.html', './src/**/*.{ts,tsx}']
```
`src/index.css`: tailwind directives + body bg (`#f8fafc` or sand-tinted), smooth page fade-in keyframe, `.safe-bottom { padding-bottom: env(safe-area-inset-bottom) }`.

### Behavior requirements
- Every data screen: `useFetch` → skeleton while loading, error card with retry button on failure.
- Reviews list: page 1 + "Load more" appends next page while `has_more`.
- SubmitReview: client-side validation (name ≥2 chars, rating ≥1 set); on submit navigate optimistically to in-page success state with `canvas-confetti` burst; comment text goes into `comment_en` or `comment_ar` based on active `lang`; `visit_date` defaults to today.
- BeachList: search debounced ~300ms; filters drive `api.getBeaches`; pull-to-refresh = lightweight touch handler that refetches when pulled >70px at scrollTop 0 (best-effort, must not break scrolling).
- RTL: rely on `dir` flipping + logical utilities; for the few directional cases use `rtl:` Tailwind variants (e.g. back arrows). All text from `t()`/`pick()` — NO hardcoded user-facing strings.
- Min 44px tap targets, bottom sheets not modals, FAB for "Write a Review".

---

## 3. File ownership (one writer per file — do not touch files you don't own)
| Agent | Files |
|---|---|
| scaffold-backend | `backend/{main.py, requirements.txt, .env.example}`, `backend/models/{__init__.py, database.py}`, `backend/schemas/{__init__.py, models.py}`, `backend/routers/__init__.py` |
| backend-routers | `backend/routers/{beaches.py, reviews.py, amenities.py}` |
| backend-seed-alembic | `backend/seed/{__init__.py, beaches_seed.py}`, `backend/alembic.ini`, `backend/alembic/{env.py, script.py.mako}`, `backend/alembic/versions/0001_initial.py` |
| scaffold-frontend | `frontend/{package.json, vite.config.ts, tsconfig*.json, tailwind.config.js, postcss.config.js, index.html, .env.example, .gitignore}`, `frontend/src/{main.tsx, App.tsx, index.css, vite-env.d.ts}`, `frontend/src/types/index.ts`, `frontend/src/i18n/{en.ts, ar.ts, index.ts}`, `frontend/src/hooks/{useLanguage.tsx, useAPI.ts}` |
| fe-components | `frontend/src/components/{Navbar.tsx, BeachCard.tsx, RatingStars.tsx, AmenityBadge.tsx, CrowdIndicator.tsx, CleanlinessBar.tsx, ReviewCard.tsx, FilterDrawer.tsx, LanguageToggle.tsx, Skeletons.tsx}` |
| fe-home | `frontend/src/pages/Home.tsx` |
| fe-list | `frontend/src/pages/BeachList.tsx` |
| fe-detail | `frontend/src/pages/BeachDetail.tsx` |
| fe-review | `frontend/src/pages/SubmitReview.tsx` |
| fe-map | `frontend/src/components/BeachMap.tsx`, `frontend/src/pages/MapView.tsx` |
| docs | `README.md` (root), `.gitignore` (root), `.env.example` (root, points at the two real ones) |
