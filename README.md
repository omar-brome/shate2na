# Shate2na · شاطئنا

> **Your guide to Lebanese beaches · دليلك للشواطئ اللبنانية**

Shate2na is a mobile-first, community-driven beach guide for Lebanon. Browse
Lebanese beaches as cards or pins on an interactive map, check ratings, crowd
levels, cleanliness and water quality, see what amenities each beach offers,
and submit your own anonymous reviews — all in a fully bilingual
Arabic/English UI with complete RTL support.

## Demo

<p align="center">
  <img src="docs/demo.gif" alt="Shate2na mobile dark-mode walkthrough" width="300" />
</p>

> 📱 Mobile walkthrough in **dark mode** — browse beaches, filter, open a beach, submit a review (with a confetti success screen), explore the clustered map, and switch to Arabic (RTL). Full-resolution video: [`docs/demo.mp4`](docs/demo.mp4).

---

## Features

- 🏖 **Beach listing** — browse 20+ real Lebanese beaches with cover photos, star ratings, crowd-level indicators, cleanliness bars, amenity icons and entrance-fee badges
- 📄 **Beach detail page** — full description, rating summary, amenities grid, embedded location map and paginated reviews
- ⭐ **Reviews** — anonymous submissions with display name, overall rating, cleanliness score, water quality, crowd level, visit date and an optional comment; beach stats recalculate automatically after every review
- 🗺 **Interactive map** — full-screen Leaflet map of Lebanon with region-colored pins, marker clustering, and a bottom sheet to jump to any beach
- 🔍 **Search & filter** — filter by region, entrance fee (free/paid), minimum rating and amenities; debounced text search across English and Arabic names
- 🌐 **Bilingual UI** — one-tap Arabic ↔ English toggle, full RTL layout flip, persisted language preference
- 🌙 **Light & dark mode** — one-tap theme toggle, follows the system preference on first visit, persisted across sessions, with a dark-tile treatment for the map
- 📱 **Mobile-first UX** — bottom navigation, bottom sheets instead of modals, floating action buttons, 44px+ tap targets, safe-area insets, pull-to-refresh, loading skeletons, optimistic review submission with a confetti success screen

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS (custom Mediterranean palette) |
| Routing | React Router v6 |
| Maps | Leaflet.js + leaflet.markercluster (OpenStreetMap tiles — free, no API key) |
| Backend | FastAPI (Python 3.14) |
| ORM / Migrations | SQLAlchemy 2.0 + Alembic |
| Database | SQLite by default (zero setup) · PostgreSQL supported |
| Validation | Pydantic v2 |
| i18n | Custom dictionary-based system (`en.ts` / `ar.ts`) with RTL switching |
| Auth | None — reviews are anonymous with a display name |

## Prerequisites

- **Python 3.14** (3.12+ should also work) — <https://www.python.org/downloads/>
- **Node.js 18+** (includes npm) — <https://nodejs.org/>

## Quick Start

The app has two halves that run side by side:

- **Backend** (FastAPI) → <http://localhost:8000> (interactive docs at `/docs`)
- **Frontend** (Vite dev server) → <http://localhost:5173>

CORS is preconfigured for exactly these two origins.

### 1. Backend

#### Windows (PowerShell or cmd)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python -m seed.beaches_seed
uvicorn main:app --reload --port 8000
```

#### macOS / Linux

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python -m seed.beaches_seed
uvicorn main:app --reload --port 8000
```

That's it — with the default SQLite configuration the database file
(`backend/shate2na.db`) is created automatically, tables are created on app
startup, and the seed script populates 20+ real Lebanese beaches with
amenities, sample reviews and precomputed stats. The seed script is
idempotent: running it again on a populated database does nothing.

The API is now live at <http://localhost:8000> — open
<http://localhost:8000/docs> for the auto-generated Swagger UI.

### 2. Frontend

Open a **second terminal**:

#### Windows (PowerShell or cmd)

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

#### macOS / Linux

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Visit <http://localhost:5173> on your phone-sized browser window (or use your
browser's device toolbar) — Shate2na is designed mobile-first.

## Configuration

Each half of the app has its own env file (the root `.env.example` is just a
pointer to these two):

| File | Variable | Default | Purpose |
|---|---|---|---|
| `backend/.env` | `DATABASE_URL` | `sqlite:///./shate2na.db` | SQLAlchemy database URL |
| `frontend/.env` | `VITE_API_URL` | `http://localhost:8000` | Base URL the frontend uses to reach the API |

## Database

### SQLite (default)

No setup needed. The backend defaults to `sqlite:///./shate2na.db` (a file
inside `backend/`), and `Base.metadata.create_all()` runs on startup so the
schema always exists for local development. Delete the `.db` file and re-run
the seed script any time you want a fresh database.

### Switching to PostgreSQL

1. Install the Postgres driver inside your backend virtualenv (it is
   intentionally **not** in `requirements.txt`):

   ```bash
   pip install "psycopg[binary]"
   ```

2. Point `DATABASE_URL` in `backend/.env` at your database using the
   `postgresql+psycopg://` scheme:

   ```
   DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/shate2na
   ```

3. Apply the migrations (from inside `backend/` with the venv active):

   ```bash
   alembic upgrade head
   ```

4. Seed the data:

   ```bash
   python -m seed.beaches_seed
   ```

### Alembic migrations

Alembic is the canonical migration path (especially for PostgreSQL).
`alembic.ini` leaves `sqlalchemy.url` blank — `alembic/env.py` injects it from
the `DATABASE_URL` environment variable (with the same SQLite default), so
Alembic always targets the same database as the app. Run all commands from
inside `backend/` with the virtualenv active:

```bash
# Apply all migrations (creates the 4 tables)
alembic upgrade head

# Roll back one revision
alembic downgrade -1

# Show current revision
alembic current

# After changing models: autogenerate a new revision, review it, then upgrade
alembic revision --autogenerate -m "describe your change"
alembic upgrade head
```

The initial schema lives in `backend/alembic/versions/0001_initial.py` and
creates the `beaches`, `amenities`, `reviews` and `beach_stats` tables.

## API Reference

Base URL: `http://localhost:8000` · Interactive docs: `/docs`

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | API banner — `{"app": "Shate2na API", "docs": "/docs"}` |
| `GET` | `/api/beaches` | List beaches. Query params: `region` (`north`\|`mount_lebanon`\|`beirut`\|`south`), `min_rating` (float — filters on average rating, excludes unreviewed beaches when set), `entrance_fee` (`free`\|`paid`), `amenity` (repeatable, e.g. `?amenity=has_parking&amenity=has_showers`), `search` (case-insensitive match on English or Arabic name), `sort` (`name` default \| `rating`) |
| `GET` | `/api/beaches/map` | Lightweight pins for the map: id, names, region, lat/lng, average rating, review count |
| `GET` | `/api/beaches/{beach_id}` | Full beach detail including amenities and stats. 404 if not found |
| `GET` | `/api/reviews/{beach_id}` | Paginated reviews, newest first. Params: `page` (default 1), `page_size` (default 10, max 50). Returns `{items, total, page, page_size, has_more}` |
| `POST` | `/api/reviews` | Submit a review (JSON body: `beach_id`, `display_name`, `overall_rating` 1–5, `cleanliness_score` 1–5, `crowd_level`, `water_quality` 1–5, optional `comment_en`/`comment_ar`, `visit_date`). Recalculates the beach's stats in the same transaction. Returns the created review, status 201 |
| `GET` | `/api/amenities/{beach_id}` | The 10 amenity booleans for a beach. 404 if not found |

Example:

```bash
curl "http://localhost:8000/api/beaches?region=south&entrance_fee=free&sort=rating"
```

## Project Structure

```
Shta2na/
├── backend/                        # FastAPI app — run commands from inside this dir
│   ├── main.py                     # App entry: CORS, routers, startup create_all
│   ├── requirements.txt
│   ├── .env.example                # DATABASE_URL (SQLite default + Postgres example)
│   ├── models/
│   │   ├── __init__.py
│   │   └── database.py             # Engine, SessionLocal, get_db, enums, ORM models
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── models.py               # Pydantic v2 request/response schemas
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── beaches.py              # GET /api/beaches, /api/beaches/map, /api/beaches/{id}
│   │   ├── reviews.py              # GET/POST reviews + beach stats recalculation
│   │   └── amenities.py            # GET /api/amenities/{beach_id}
│   ├── seed/
│   │   ├── __init__.py
│   │   └── beaches_seed.py         # 20+ real Lebanese beaches + sample reviews + stats
│   ├── alembic.ini
│   └── alembic/
│       ├── env.py                  # Reads DATABASE_URL, targets Base.metadata
│       ├── script.py.mako
│       └── versions/
│           └── 0001_initial.py     # Initial 4-table schema
├── frontend/                       # Vite + React + TypeScript app
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js          # Mediterranean palette design tokens
│   ├── postcss.config.js
│   ├── index.html
│   ├── .env.example                # VITE_API_URL
│   └── src/
│       ├── main.tsx
│       ├── App.tsx                 # Routes + LanguageProvider + bottom Navbar
│       ├── index.css
│       ├── vite-env.d.ts
│       ├── types/
│       │   └── index.ts            # Shared TS types, crowd/region color maps
│       ├── i18n/
│       │   ├── en.ts               # English dictionary
│       │   ├── ar.ts               # Arabic dictionary (same key tree)
│       │   └── index.ts
│       ├── hooks/
│       │   ├── useLanguage.tsx     # lang/dir/toggle/t()/pick(), RTL switching
│       │   ├── useTheme.tsx        # light/dark theme, system default, persistence
│       │   └── useAPI.ts           # API client + useFetch with retry
│       ├── components/
│       │   ├── Navbar.tsx          # Bottom nav: Beaches · Map · Top Rated
│       │   ├── BeachCard.tsx
│       │   ├── BeachMap.tsx        # Plain Leaflet + markercluster wrapper
│       │   ├── RatingStars.tsx
│       │   ├── AmenityBadge.tsx
│       │   ├── CrowdIndicator.tsx
│       │   ├── CleanlinessBar.tsx
│       │   ├── ReviewCard.tsx
│       │   ├── FilterDrawer.tsx    # Bottom-sheet filters
│       │   ├── LanguageToggle.tsx
│       │   ├── ThemeToggle.tsx     # Light/dark toggle (sun/moon)
│       │   └── Skeletons.tsx       # Loading placeholders
│       └── pages/
│           ├── Home.tsx            # Hero, quick stats, featured carousel
│           ├── BeachList.tsx       # Search, filters, pull-to-refresh (also /top)
│           ├── BeachDetail.tsx     # Full info, amenities, mini map, reviews
│           ├── SubmitReview.tsx    # Review form + confetti success screen
│           └── MapView.tsx         # Full-screen clustered map + bottom sheet
├── docs/
│   ├── demo.gif                    # Mobile dark-mode walkthrough (README preview)
│   ├── demo.mp4                    # Full-resolution demo video
│   └── screenshots/                # Light + dark + Arabic screenshots
├── capture.py                      # Playwright script that generates the media
├── SPEC.md                         # Product specification
├── CONTRACT.md                     # Binding technical contract for build agents
├── DARKMODE.md                     # Dark-mode design contract
├── .env.example                    # Pointer to the backend/frontend env files
├── .gitignore
└── README.md
```

## Screenshots

**Dark mode** (mobile)

| Home | Beaches | Beach detail | Map | Write a review |
|---|---|---|---|---|
| ![Home](docs/screenshots/home-dark.png) | ![Beaches](docs/screenshots/list-dark.png) | ![Beach detail](docs/screenshots/detail-dark.png) | ![Map](docs/screenshots/map-dark.png) | ![Write a review](docs/screenshots/review-dark.png) |

**Light mode & Arabic (RTL)** — toggle either from the top bar

| Home (light) | Beaches (light) | Beach detail (light) | Beaches — العربية |
|---|---|---|---|
| ![Home light](docs/screenshots/home-light.png) | ![Beaches light](docs/screenshots/list-light.png) | ![Beach detail light](docs/screenshots/detail-light.png) | ![Arabic RTL](docs/screenshots/list-ar-dark.png) |

> Captured with [`capture.py`](capture.py) (Playwright, iPhone-sized viewport).

## Troubleshooting

- **`uvicorn: command not found` / not recognized** — make sure the
  virtualenv is activated (`.venv\Scripts\activate` on Windows,
  `source .venv/bin/activate` on macOS/Linux). Alternatively run
  `python -m uvicorn main:app --reload --port 8000`.
- **PowerShell blocks `activate`** — run
  `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use
  `.venv\Scripts\activate.bat` from cmd.
- **Frontend shows network errors** — confirm the backend is running on port
  8000 and `VITE_API_URL` in `frontend/.env` matches it. Restart `npm run dev`
  after changing `.env`.
- **Empty beach list** — run the seed script:
  `python -m seed.beaches_seed` from inside `backend/`.
- **Port already in use** — change the backend port
  (`uvicorn main:app --reload --port 8001`) and update `VITE_API_URL`
  accordingly; CORS only allows `localhost:5173`/`127.0.0.1:5173` for the
  frontend, so keep Vite on its default port.

## License

Built as a community project for Lebanon's beaches. 🇱🇧
