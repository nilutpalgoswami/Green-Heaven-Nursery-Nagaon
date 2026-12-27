import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  Copy,
  Flower2,
  Leaf,
  RotateCcw,
  Sprout,
  Trees,
  X,
} from 'lucide-react';
import type { Product } from '../types/nursery';

export type PlantImageTarget = Pick<
  Product,
  'id' | 'name' | 'category' | 'subCategory' | 'customImage' | 'botanicalQuery' | 'image'
>;

const CACHE_PREFIX = 'ghn_plant_img_v1_';
const ADMIN_OVERRIDE_PREFIX = 'ghn_plant_custom_img_v1_';
const ADMIN_UPDATE_EVENT = 'ghn-plant-image-updated';
const MAX_CONCURRENT_REQUESTS = 4;

// ---- Shared session deduplication & concurrency-limited request queue ----

const claimedCanonicalUrls = new Map<string, string>(); // canonicalUrl -> plantId
const inFlightFetches = new Map<string, Promise<string | null>>();

let activeRequests = 0;
const requestQueue: Array<() => void> = [];

function enqueueRequest<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = () => {
      activeRequests += 1;
      task()
        .then(resolve, reject)
        .finally(() => {
          activeRequests = Math.max(0, activeRequests - 1);
          const next = requestQueue.shift();
          if (next) next();
        });
    };

    if (activeRequests < MAX_CONCURRENT_REQUESTS) {
      run();
    } else {
      requestQueue.push(run);
    }
  });
}

function canonicalizeImageUrl(url: string): string {
  try {
    const clean = url.trim().split('?')[0].split('#')[0];
    // Normalize Wikimedia thumbnail widths so 300px and 600px of the same file match
    const normalized = clean
      .replace(/^https?:\/\//i, '')
      .replace(/\/thumb\//i, '/')
      .replace(/\/\d+px-([^/]+)$/i, '/$1');
    return normalized.toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

function hydrateClaimedUrlsFromStorage() {
  if (typeof window === 'undefined') return;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(CACHE_PREFIX)) continue;
      const plantId = key.slice(CACHE_PREFIX.length);
      const val = window.localStorage.getItem(key);
      if (val && val !== 'NONE') {
        const canon = canonicalizeImageUrl(val);
        if (!claimedCanonicalUrls.has(canon)) {
          claimedCanonicalUrls.set(canon, plantId);
        }
      }
    }
  } catch {
    // Ignore storage access restrictions
  }
}

hydrateClaimedUrlsFromStorage();

function isUrlAvailableForPlant(url: string, plantId: string): boolean {
  const canon = canonicalizeImageUrl(url);
  const owner = claimedCanonicalUrls.get(canon);
  return !owner || owner === plantId;
}

function claimUrlForPlant(url: string, plantId: string) {
  const canon = canonicalizeImageUrl(url);
  if (!claimedCanonicalUrls.has(canon)) {
    claimedCanonicalUrls.set(canon, plantId);
  }
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const PHOTO_EXT_RE = /\.(jpe?g|png|webp)$/i;
const BLOCKED_EXT_RE = /\.(svg|pdf|tif|tiff|gif|djvu|ogg|ogv|webm|mp4)$/i;
const BLOCKED_FILENAME_RE =
  /(^|[_\-\s/])(map|range|distribution|locator|icon|logo|flag|diagram|chart|coat_of_arms|commons-logo|wiki|question_book|blank|stub|schema|cladogram)([_\-\s/.]|$)/i;

function isValidRealPhoto(displayUrl: string, sourceFileUrl?: string): boolean {
  if (!displayUrl) return false;
  const checkSource = (sourceFileUrl || displayUrl).split('?')[0].split('#')[0];
  const checkDisplay = displayUrl.split('?')[0].split('#')[0];

  if (BLOCKED_EXT_RE.test(checkSource) || BLOCKED_EXT_RE.test(checkDisplay)) {
    return false;
  }
  if (!PHOTO_EXT_RE.test(checkSource) && !PHOTO_EXT_RE.test(checkDisplay)) {
    return false;
  }
  // Reject Wikimedia's rasterized SVG thumbs like `Something.svg/600px-Something.svg.png`
  if (/\.svg(\/|$)/i.test(checkDisplay) || /\.svg(\/|$)/i.test(checkSource)) {
    return false;
  }
  if (BLOCKED_FILENAME_RE.test(checkSource) || BLOCKED_FILENAME_RE.test(checkDisplay)) {
    return false;
  }
  return true;
}

function upgradeWikimediaThumbWidth(url: string, targetWidth = 600): string {
  if (!url) return url;
  return url.replace(/\/(\d+)px-([^/?#]+)(\?.*)?$/i, `/${targetWidth}px-$2$3`);
}

function readLocalStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorage(key: string, value: string) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

function removeLocalStorage(key: string) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Helper for non-PlantImage consumers (e.g. Order records) to pick up a plant's
 * custom photo or already-cached unique Wikimedia photo.
 */
export function getResolvedPlantImageUrl(plant: Partial<PlantImageTarget>): string {
  if (!plant.id) return plant.customImage || plant.image || '';
  const adminOverride = readLocalStorage(`${ADMIN_OVERRIDE_PREFIX}${plant.id}`);
  if (adminOverride && isSafeImageUrl(adminOverride)) return adminOverride;
  if (plant.customImage && plant.customImage.trim()) return plant.customImage.trim();
  if (plant.image && plant.image.trim()) return plant.image.trim();
  const cached = readLocalStorage(`${CACHE_PREFIX}${plant.id}`);
  if (cached && cached !== 'NONE') return cached;
  return '';
}

async function fetchWikipediaSummaryPhoto(
  query: string,
  plantId: string
): Promise<string | null> {
  if (!query.trim()) return null;
  try {
    const endpoint = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      query.trim()
    )}`;
    const res = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      type?: string;
      thumbnail?: { source?: string };
      originalimage?: { source?: string };
    };
    if (data.type === 'disambiguation') return null;

    const orig = data.originalimage?.source;
    const thumb = data.thumbnail?.source;
    const candidate = thumb
      ? upgradeWikimediaThumbWidth(thumb, 600)
      : orig || '';

    if (
      candidate &&
      isValidRealPhoto(candidate, orig || candidate) &&
      isUrlAvailableForPlant(candidate, plantId)
    ) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

interface CommonsPage {
  index?: number;
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
  }>;
}

async function fetchWikimediaCommonsPhoto(
  searchQuery: string,
  plantId: string,
  limit = 5
): Promise<string | null> {
  if (!searchQuery.trim()) return null;
  try {
    const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      searchQuery.trim()
    )}&gsrlimit=${limit}&prop=imageinfo&iiprop=url|mime&iiurlwidth=600&format=json&origin=*`;
    const res = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: { pages?: Record<string, CommonsPage> };
    };
    const pagesObj = data.query?.pages;
    if (!pagesObj) return null;

    const pages = Object.values(pagesObj).sort(
      (a, b) => (a.index ?? 999) - (b.index ?? 999)
    );

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = (info.mime || '').toLowerCase();
      if (mime && !['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(mime)) {
        continue;
      }
      const sourceUrl = info.url || '';
      const displayUrl = info.thumburl || sourceUrl;
      if (
        displayUrl &&
        isValidRealPhoto(displayUrl, sourceUrl) &&
        isUrlAvailableForPlant(displayUrl, plantId)
      ) {
        return displayUrl;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveUniquePlantPhoto(plant: PlantImageTarget): Promise<string | null> {
  const existing = inFlightFetches.get(plant.id);
  if (existing) return existing;

  const task = enqueueRequest<string | null>(async () => {
    const query = (plant.botanicalQuery || plant.name).trim();

    // Step 3a: Wikipedia REST API summary thumbnail
    let resolved = await fetchWikipediaSummaryPhoto(query, plant.id);

    // Step 3b: Wikimedia Commons Search API fallback
    if (!resolved) {
      resolved = await fetchWikimediaCommonsPhoto(`${plant.name} plant`, plant.id, 5);
    }

    // Extra targeted Commons fallback using botanicalQuery if different from plant.name
    if (!resolved && plant.botanicalQuery && plant.botanicalQuery.toLowerCase() !== plant.name.toLowerCase()) {
      resolved = await fetchWikimediaCommonsPhoto(plant.botanicalQuery, plant.id, 8);
    }

    if (resolved) {
      claimUrlForPlant(resolved, plant.id);
      writeLocalStorage(`${CACHE_PREFIX}${plant.id}`, resolved);
      return resolved;
    }

    return null;
  }).finally(() => {
    inFlightFetches.delete(plant.id);
  });

  inFlightFetches.set(plant.id, task);
  return task;
}

function checkAdminMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('admin') === 'true') return true;
    const hashQuery = window.location.hash.includes('?')
      ? window.location.hash.slice(window.location.hash.indexOf('?'))
      : '';
    if (hashQuery) {
      const hashParams = new URLSearchParams(hashQuery);
      if (hashParams.get('admin') === 'true') return true;
    }
  } catch {
    // Ignore URL parsing errors
  }
  return false;
}

function CategoryBotanicalIcon({
  category,
  subCategory,
  className = 'w-8 h-8',
}: {
  category?: string;
  subCategory?: string;
  className?: string;
}) {
  if (subCategory === 'Palms & Dracaena' || category === 'Palm Trees') {
    return <Trees className={className} aria-hidden="true" />;
  }
  if (
    subCategory === 'Succulents' ||
    subCategory === 'Lucky & Desk' ||
    category === 'Fruit Plants'
  ) {
    return <Sprout className={className} aria-hidden="true" />;
  }
  if (category === 'Outdoor Plants' || category === 'Decorative Plants') {
    return <Flower2 className={className} aria-hidden="true" />;
  }
  return <Leaf className={className} aria-hidden="true" />;
}

interface SwapPhotoModalProps {
  plant: PlantImageTarget;
  currentUrl: string;
  onApply: (newUrl: string) => void;
  onReset: () => void;
  onClose: () => void;
}

const SwapPhotoModal: React.FC<SwapPhotoModalProps> = ({
  plant,
  currentUrl,
  onApply,
  onReset,
  onClose,
}) => {
  const [urlInput, setUrlInput] = useState(currentUrl || '');
  const [previewError, setPreviewError] = useState(false);
  const [copied, setCopied] = useState(false);

  const trimmed = urlInput.trim();
  const urlValid = trimmed.length > 0 && isSafeImageUrl(trimmed);

  const snippet = useMemo(() => {
    const safeUrl = trimmed.replace(/'/g, "\\'");
    const safeQuery = (plant.botanicalQuery || plant.name).replace(/'/g, "\\'");
    return `  // Update entry for "${plant.id}" in src/data/plants.ts:\n  slug: '${plant.id}',\n  customImage: '${safeUrl}',\n  botanicalQuery: '${safeQuery}',`;
  }, [plant.id, plant.botanicalQuery, plant.name, trimmed]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement('textarea');
      ta.value = snippet;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Swap Photo for ${plant.name}`}
      onClick={onClose}
    >
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[1px]" />
      <div
        className="relative z-10 bg-white rounded-[14px] border border-[#E4E8E5] max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E4E8E5] pb-3">
          <div>
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#1B4332] bg-[#E8F1EC] px-2 py-0.5 rounded-full mb-1">
              Quick Photo Manager (?admin=true)
            </span>
            <h3 className="text-base font-bold text-[#181C18] leading-snug">{plant.name}</h3>
            <p className="text-xs text-[#525B54] mt-0.5">
              ID: <code className="font-mono text-[#1B4332]">{plant.id}</code> · Query:{' '}
              <span className="italic">{plant.botanicalQuery || plant.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo manager"
            className="p-1.5 rounded-[8px] text-[#525B54] hover:text-[#181C18] hover:bg-[#F2F5F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <label
            htmlFor={`swap-url-${plant.id}`}
            className="block text-xs font-semibold text-[#181C18]"
          >
            Paste Nursery Photo URL (ImgBB, Cloudinary, GitHub, or /images/plants/{plant.id}.jpg)
          </label>
          <input
            id={`swap-url-${plant.id}`}
            type="text"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              setPreviewError(false);
            }}
            placeholder={`https://i.ibb.co/... or /images/plants/${plant.id}.jpg`}
            className="w-full px-3 py-2.5 rounded-[8px] border border-[#CFE0D5] bg-[#FAF9F6] focus:bg-white focus:border-[#1B4332] text-xs sm:text-sm text-[#181C18] focus:outline-none"
          />
          {trimmed && !urlValid && (
            <p className="text-xs text-[#B91C1C]">
              Please enter a valid https://, http://, or relative /images/... photo URL.
            </p>
          )}
        </div>

        {/* Live Preview Box */}
        <div className="rounded-[10px] border border-[#E4E8E5] bg-[#F2F5F3] overflow-hidden h-48 flex items-center justify-center relative">
          {urlValid && !previewError ? (
            <img
              src={trimmed}
              alt={plant.name}
              referrerPolicy="no-referrer"
              onError={() => setPreviewError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-center px-4 text-[#525B54]">
              <Camera className="w-7 h-7 mx-auto mb-1.5 opacity-45" />
              <p className="text-xs font-medium">
                {previewError
                  ? 'Could not load preview from this URL. Check that it links directly to an image.'
                  : 'Paste an image URL above to preview it live'}
              </p>
            </div>
          )}
        </div>

        {/* Copyable plants.ts snippet */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#525B54]">
              Ready-to-paste `plants.ts` entry
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy plants.ts Entry'}</span>
            </button>
          </div>
          <pre className="text-[11px] font-mono bg-[#F8FBF8] border border-[#E4E8E5] rounded-[8px] p-2.5 overflow-x-auto text-[#0F4229] whitespace-pre-wrap">
            {snippet}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E8E5]">
          <button
            type="button"
            onClick={() => {
              onReset();
              setUrlInput('');
              setPreviewError(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#E4E8E5] text-xs font-semibold text-[#525B54] hover:text-[#181C18] hover:bg-[#F2F5F3]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Auto Photo</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-[8px] border border-[#E4E8E5] text-xs font-semibold text-[#181C18] hover:bg-[#F2F5F3]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!urlValid}
              onClick={() => {
                if (!urlValid) return;
                onApply(trimmed);
                onClose();
              }}
              className="px-4 py-2 rounded-[8px] bg-[#1B4332] hover:bg-[#133124] disabled:opacity-45 text-white text-xs font-semibold"
            >
              Apply Live Preview
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export interface PlantImageProps {
  plant: PlantImageTarget;
  /** Optional override classes for the <img> / container (defaults to uniform `object-cover w-full h-56`) */
  className?: string;
  /** Optional wrapper classes */
  wrapperClassName?: string;
  /** Enable subtle hover zoom (defaults to true) */
  hoverZoom?: boolean;
  /** Allow the ?admin=true Swap Photo button (defaults to true) */
  enableAdminSwap?: boolean;
  /** Compact mode for small cart/search thumbnails */
  compact?: boolean;
}

export const PlantImage: React.FC<PlantImageProps> = ({
  plant,
  className = 'object-cover w-full h-56',
  wrapperClassName = 'relative w-full h-full overflow-hidden',
  hoverZoom = true,
  enableAdminSwap = true,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(checkAdminMode);
  const [swapOpen, setSwapOpen] = useState(false);

  const getInitialImmediateUrl = (): string | null => {
    // Admin local live override takes top priority while curating
    const adminOverride = readLocalStorage(`${ADMIN_OVERRIDE_PREFIX}${plant.id}`);
    if (adminOverride && isSafeImageUrl(adminOverride)) {
      return adminOverride;
    }
    // Step 1: plant.customImage (or seller-uploaded plant.image)
    const direct = (plant.customImage || plant.image || '').trim();
    if (direct && isSafeImageUrl(direct)) {
      return direct;
    }
    // Step 2: localStorage cache (`ghn_plant_img_v1_<plant.id>`)
    const cached = readLocalStorage(`${CACHE_PREFIX}${plant.id}`);
    if (cached && cached !== 'NONE' && isSafeImageUrl(cached)) {
      claimUrlForPlant(cached, plant.id);
      return cached;
    }
    return null;
  };

  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() => getInitialImmediateUrl());
  const [status, setStatus] = useState<'idle' | 'loading' | 'loaded' | 'fallback'>(() =>
    getInitialImmediateUrl() ? 'loading' : 'idle'
  );
  const [imgLoaded, setImgLoaded] = useState(false);

  // Sync admin mode on URL changes
  useEffect(() => {
    const syncAdmin = () => setIsAdmin(checkAdminMode());
    window.addEventListener('popstate', syncAdmin);
    window.addEventListener('hashchange', syncAdmin);
    return () => {
      window.removeEventListener('popstate', syncAdmin);
      window.removeEventListener('hashchange', syncAdmin);
    };
  }, []);

  // Re-evaluate if plant changes or another instance updates the admin override
  useEffect(() => {
    const refresh = () => {
      const immediate = getInitialImmediateUrl();
      setResolvedUrl(immediate);
      setImgLoaded(false);
      setStatus(immediate ? 'loading' : 'idle');
    };
    refresh();

    const onCustomUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<{ plantId?: string }>).detail;
      if (!detail?.plantId || detail.plantId === plant.id) {
        refresh();
      }
    };
    window.addEventListener(ADMIN_UPDATE_EVENT, onCustomUpdate);
    return () => window.removeEventListener(ADMIN_UPDATE_EVENT, onCustomUpdate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plant.id, plant.customImage, plant.image]);

  // Step 3: Lazy-load via IntersectionObserver only when needed
  useEffect(() => {
    if (resolvedUrl || status === 'fallback') return;
    const node = containerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [resolvedUrl, status]);

  // Trigger Wikipedia -> Wikimedia Commons fetch when in viewport
  useEffect(() => {
    if (!inView || resolvedUrl || status === 'fallback') return;

    let cancelled = false;
    setStatus('loading');

    resolveUniquePlantPhoto(plant).then((url) => {
      if (cancelled) return;
      if (url) {
        setResolvedUrl(url);
        setImgLoaded(false);
        setStatus('loading');
      } else {
        setStatus('fallback');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [inView, resolvedUrl, status, plant]);

  const handleApplySwap = (newUrl: string) => {
    writeLocalStorage(`${ADMIN_OVERRIDE_PREFIX}${plant.id}`, newUrl);
    setResolvedUrl(newUrl);
    setImgLoaded(false);
    setStatus('loading');
    window.dispatchEvent(
      new CustomEvent(ADMIN_UPDATE_EVENT, { detail: { plantId: plant.id } })
    );
  };

  const handleResetSwap = () => {
    removeLocalStorage(`${ADMIN_OVERRIDE_PREFIX}${plant.id}`);
    removeLocalStorage(`${CACHE_PREFIX}${plant.id}`);
    const direct = (plant.customImage || plant.image || '').trim();
    if (direct && isSafeImageUrl(direct)) {
      setResolvedUrl(direct);
      setStatus('loading');
    } else {
      setResolvedUrl(null);
      setStatus('idle');
      setInView(true);
    }
    setImgLoaded(false);
    window.dispatchEvent(
      new CustomEvent(ADMIN_UPDATE_EVENT, { detail: { plantId: plant.id } })
    );
  };

  const handleImgError = () => {
    // If a cached URL broke, evict it so it doesn't stick forever
    const cached = readLocalStorage(`${CACHE_PREFIX}${plant.id}`);
    if (cached && cached === resolvedUrl) {
      removeLocalStorage(`${CACHE_PREFIX}${plant.id}`);
    }
    setResolvedUrl(null);
    setImgLoaded(false);
    setStatus('fallback');
  };

  const showShimmer = !imgLoaded && status !== 'fallback';

  return (
    <div ref={containerRef} className={wrapperClassName}>
      {/* Green-tinted loading skeleton shimmer */}
      {showShimmer && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-r from-[#E4F0E8] via-[#F2F8F4] to-[#E4F0E8] animate-pulse flex flex-col items-center justify-center text-[#1B4332]/40`}
        >
          <Leaf className={compact ? 'w-4 h-4' : 'w-7 h-7'} />
        </div>
      )}

      {/* Resolved photo */}
      {resolvedUrl && status !== 'fallback' && (
        <img
          src={resolvedUrl}
          alt={plant.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onLoad={() => {
            setImgLoaded(true);
            setStatus('loaded');
          }}
          onError={handleImgError}
          className={`${className} ${
            hoverZoom ? 'group-hover:scale-[1.04] transition-transform duration-300' : ''
          } ${imgLoaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300`}
        />
      )}

      {/* Clean botanical placeholder card when both APIs have no verified photo */}
      {status === 'fallback' && (
        <div
          className={`${className} bg-gradient-to-br from-[#E7F3EC] via-[#F3F8F5] to-[#DCECE2] text-[#1B4332] flex flex-col items-center justify-center text-center ${
            compact ? 'p-1.5' : 'p-4'
          }`}
        >
          <div
            className={`${
              compact ? 'w-7 h-7' : 'w-11 h-11 mb-2'
            } rounded-full bg-white/85 border border-[#CFE0D5] flex items-center justify-center text-[#1B4332] shadow-2xs`}
          >
            <CategoryBotanicalIcon
              category={plant.category}
              subCategory={plant.subCategory}
              className={compact ? 'w-3.5 h-3.5' : 'w-5 h-5'}
            />
          </div>
          {!compact && (
            <>
              <span className="text-xs font-bold text-[#0F4229] line-clamp-2 px-2 leading-snug">
                {plant.name}
              </span>
              <span className="text-[10px] font-medium text-[#348E38] mt-1">
                {plant.subCategory || plant.category}
              </span>
            </>
          )}
        </div>
      )}

      {/* Quick Photo Manager button — visible ONLY when ?admin=true */}
      {isAdmin && enableAdminSwap && !compact && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSwapOpen(true);
          }}
          className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#0F4229]/90 hover:bg-[#1B4332] text-white text-[11px] font-semibold shadow-md border border-white/20 backdrop-blur-xs transition-colors"
          title="Swap photo URL for this plant"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Swap Photo</span>
        </button>
      )}

      {swapOpen && (
        <SwapPhotoModal
          plant={plant}
          currentUrl={resolvedUrl || ''}
          onApply={handleApplySwap}
          onReset={handleResetSwap}
          onClose={() => setSwapOpen(false)}
        />
      )}
    </div>
  );
};
