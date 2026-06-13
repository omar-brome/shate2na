import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Amenities,
  Beach,
  BeachFilters,
  MapPin,
  Review,
  ReviewCreate,
  ReviewPage,
} from '../types';

export const API_BASE: string =
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

// apiFetch is not a React component, so it can't use the useLanguage() hook.
// It reads the persisted language directly (same key the LanguageProvider uses)
// so network-error text matches the active UI language.
function networkErrorMessage(): string {
  let lang = 'en';
  try {
    lang = localStorage.getItem('shate2na-lang') ?? 'en';
  } catch {
    // localStorage unavailable — fall back to English
  }
  return lang === 'ar'
    ? 'خطأ في الشبكة — تعذّر الوصول إلى الخادم'
    : 'Network error — could not reach the server';
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new Error(networkErrorMessage());
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body: unknown = await res.json();
      if (body !== null && typeof body === 'object' && 'detail' in body) {
        const detail = (body as { detail: unknown }).detail;
        message = typeof detail === 'string' ? detail : JSON.stringify(detail);
      }
    } catch {
      // body not JSON — keep the status message
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getBeaches(
    filters?: Partial<BeachFilters> & { sort?: 'rating' | 'name' },
  ): Promise<Beach[]> {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.region) params.set('region', filters.region);
      if (filters.entrance_fee) params.set('entrance_fee', filters.entrance_fee);
      if (filters.min_rating !== undefined && filters.min_rating > 0) {
        params.set('min_rating', String(filters.min_rating));
      }
      if (filters.search && filters.search.trim() !== '') {
        params.set('search', filters.search.trim());
      }
      if (filters.sort) params.set('sort', filters.sort);
      for (const amenity of filters.amenities ?? []) {
        params.append('amenity', amenity);
      }
    }
    const qs = params.toString();
    return apiFetch<Beach[]>(`/api/beaches${qs ? `?${qs}` : ''}`);
  },

  getBeach(id: string): Promise<Beach> {
    return apiFetch<Beach>(`/api/beaches/${id}`);
  },

  getMapPins(): Promise<MapPin[]> {
    return apiFetch<MapPin[]>('/api/beaches/map');
  },

  getReviews(beachId: string, page = 1): Promise<ReviewPage> {
    return apiFetch<ReviewPage>(`/api/reviews/${beachId}?page=${page}&page_size=10`);
  },

  getAmenities(beachId: string): Promise<Amenities> {
    return apiFetch<Amenities>(`/api/amenities/${beachId}`);
  },

  postReview(payload: ReviewCreate): Promise<Review> {
    return apiFetch<Review>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export interface UseFetchResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

export function useFetch<T>(
  fetcher: () => Promise<T>,
  deps: unknown[],
): UseFetchResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Keep the latest fetcher without forcing it into the effect deps —
  // callers pass inline closures, so identity changes every render.
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetcherRef
      .current()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return { data, loading, error, retry };
}
