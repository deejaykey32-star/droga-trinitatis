export interface AppLanguage {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  bcp47: string;
}

/**
 * Exact 16-language catalog matching wnr365.pages.dev
 */
export const APP_LANGUAGES: AppLanguage[] = [
  { code: 'pl', name: 'Polski', nativeName: 'Polski', flag: '🇵🇱', bcp47: 'pl-PL' },
  { code: 'en', name: 'Angielski', nativeName: 'English', flag: '🇬🇧', bcp47: 'en-US' },
  { code: 'es', name: 'Hiszpański', nativeName: 'Español', flag: '🇪🇸', bcp47: 'es-ES' },
  { code: 'it', name: 'Włoski', nativeName: 'Italiano', flag: '🇮🇹', bcp47: 'it-IT' },
  { code: 'de', name: 'Niemiecki', nativeName: 'Deutsch', flag: '🇩🇪', bcp47: 'de-DE' },
  { code: 'fr', name: 'Francuski', nativeName: 'Français', flag: '🇫🇷', bcp47: 'fr-FR' },
  { code: 'pt', name: 'Portugalski', nativeName: 'Português', flag: '🇵🇹', bcp47: 'pt-PT' },
  { code: 'uk', name: 'Ukraiński', nativeName: 'Українська', flag: '🇺🇦', bcp47: 'uk-UA' },
  { code: 'la', name: 'Łacina', nativeName: 'Lingua Latina', flag: '🇻🇦', bcp47: 'la' },
  { code: 'cs', name: 'Czeski', nativeName: 'Čeština', flag: '🇨🇿', bcp47: 'cs-CZ' },
  { code: 'sk', name: 'Słowacki', nativeName: 'Slovenčina', flag: '🇸🇰', bcp47: 'sk-SK' },
  { code: 'hu', name: 'Węgierski', nativeName: 'Magyar', flag: '🇭🇺', bcp47: 'hu-HU' },
  { code: 'ro', name: 'Rumuński', nativeName: 'Română', flag: '🇷🇴', bcp47: 'ro-RO' },
  { code: 'lt', name: 'Litewski', nativeName: 'Lietuvių', flag: '🇱🇹', bcp47: 'lt-LT' },
  { code: 'el', name: 'Grecki', nativeName: 'Ελληνικά', flag: '🇬🇷', bcp47: 'el-GR' },
  { code: 'ru', name: 'Rosyjski', nativeName: 'Русский', flag: '🌐', bcp47: 'ru-RU' },
];

export const VALID_LANG_CODES = new Set(APP_LANGUAGES.map((l) => l.code));

export function getLanguageMeta(code: string): AppLanguage {
  return APP_LANGUAGES.find((l) => l.code === code) ?? APP_LANGUAGES[0];
}

const STORAGE_PREFIX = 'via_trinitatis_tr_v1_';
const MAX_PERSISTED_ENTRIES = 3000;
const FAILED_COOLDOWN_MS = 25_000;

const langCaches = new Map<string, Map<string, string>>();
const loadedStorageLangs = new Set<string>();
const inFlightRequests = new Map<string, Promise<string | null>>();
const failedCooldowns = new Map<string, number>();

const originalNodeText = new WeakMap<Node, string>();
const appliedNodeText = new WeakMap<Node, string>();
const originalElementAttrs = new WeakMap<Element, Record<string, string>>();

function getLangMap(lang: string): Map<string, string> {
  let map = langCaches.get(lang);
  if (!map) {
    map = new Map<string, string>();
    langCaches.set(lang, map);
  }
  if (!loadedStorageLangs.has(lang)) {
    loadedStorageLangs.add(lang);
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${lang}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string' && v.trim()) {
            map.set(k, v);
          }
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }
  return map;
}

function persistLangMap(lang: string) {
  const map = langCaches.get(lang);
  if (!map) return;
  try {
    const entries = Array.from(map.entries());
    const sliced = entries.length > MAX_PERSISTED_ENTRIES ? entries.slice(entries.length - MAX_PERSISTED_ENTRIES) : entries;
    const obj: Record<string, string> = {};
    for (const [k, v] of sliced) {
      obj[k] = v;
    }
    localStorage.setItem(`${STORAGE_PREFIX}${lang}`, JSON.stringify(obj));
  } catch {
    // Ignore quota errors
  }
}

function preserveWhitespace(original: string, translated: string): string {
  const lead = original.match(/^\s*/)?.[0] ?? '';
  const trail = original.match(/\s*$/)?.[0] ?? '';
  return `${lead}${translated}${trail}`;
}

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  if (el.closest('[data-no-translate="true"]')) return true;
  const tag = el.tagName;
  if (
    tag === 'SCRIPT' ||
    tag === 'STYLE' ||
    tag === 'NOSCRIPT' ||
    tag === 'CODE' ||
    tag === 'PRE' ||
    tag === 'TEXTAREA' ||
    tag === 'INPUT'
  ) {
    return true;
  }
  return false;
}

function isTranslatableString(text: string): boolean {
  if (!text || text.length < 2) return false;
  // Must contain at least one letter (Latin/Polish/Greek/Cyrillic)
  if (!/[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/.test(text)) return false;
  // Skip pure Roman dates / shorthand like "14 VI", "29 II", "30 km", "R1:", "0 km", "35°N", "15°E", "wnr365.pages.dev"
  if (/^\d{1,2}\s+(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)$/.test(text)) return false;
  if (/^[\d\s.,–—\-+/]+(km|°[NSEW]|×|%)$/.test(text)) return false;
  if (/^(wnr365|wnr365\.pages\.dev|WnR365|Nowy RHZ365|RHZ365|Biblia365|Peligrim 365|Via Trinitatis 365|Droga365)$/i.test(text)) {
    return false;
  }
  if (/^R[1-4]:$/.test(text)) return false;
  return true;
}

function splitLongString(text: string, maxLen = 450): string[] {
  if (text.length <= maxLen) return [text];
  const sentences = text.split(/(?<=[.!?…])\s+/);
  const parts: string[] = [];
  let acc = '';
  for (const s of sentences) {
    if (!s) continue;
    if (s.length > maxLen) {
      if (acc) {
        parts.push(acc.trim());
        acc = '';
      }
      for (let i = 0; i < s.length; i += maxLen) {
        parts.push(s.slice(i, i + maxLen).trim());
      }
    } else if ((acc + ' ' + s).trim().length > maxLen) {
      if (acc) parts.push(acc.trim());
      acc = s;
    } else {
      acc = acc ? `${acc} ${s}` : s;
    }
  }
  if (acc.trim()) parts.push(acc.trim());
  return parts;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      window.clearTimeout(timer);
      throw new DOMException('Aborted', 'AbortError');
    }
    externalSignal.addEventListener('abort', onAbort, { once: true });
  }

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onAbort);
  }
}

async function fetchBatchTranslation(
  batch: string[],
  targetLang: string,
  signal?: AbortSignal
): Promise<string[] | null> {
  if (batch.length === 0 || signal?.aborted) return [];

  // 1. Primary: central Cloudflare Workers AI + 30-day Edge Cache batch endpoint
  try {
    const res = await fetchWithTimeout(
      'https://widokinaraj.pl/api/translate-batch',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetLang, texts: batch, sourceLang: 'pl' }),
      },
      12000,
      signal
    );
    if (res.ok) {
      const data = (await res.json()) as { translations?: unknown };
      if (Array.isArray(data.translations) && data.translations.length === batch.length) {
        return data.translations.map((v, i) =>
          typeof v === 'string' && v.trim() ? v.trim() : batch[i]
        );
      }
    }
  } catch {
    if (signal?.aborted) return null;
    // fall through to MyMemory backup
  }

  // 2. Fallback: keyless client-side translation via MyMemory public endpoint
  const results = new Array<string | null>(batch.length).fill(null);
  const concurrency = 3;
  for (let i = 0; i < batch.length; i += concurrency) {
    if (signal?.aborted) return null;
    const slice = batch.slice(i, i + concurrency);
    await Promise.all(
      slice.map(async (item, offset) => {
        if (signal?.aborted) return;
        try {
          const parts = splitLongString(item, 440);
          const translatedParts: string[] = [];
          for (const part of parts) {
            if (signal?.aborted) return;
            const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(part)}&langpair=pl|${encodeURIComponent(targetLang)}`;
            const res = await fetchWithTimeout(url, {}, 6000, signal);
            if (!res.ok) return;
            const json = await res.json();
            const tr = json?.responseData?.translatedText;
            if (!tr || typeof tr !== 'string' || tr.includes('MYMEMORY WARNING') || tr.includes('QUERY LENGTH LIMIT')) {
              return;
            }
            translatedParts.push(tr.trim());
          }
          results[i + offset] = translatedParts.join(' ');
        } catch {
          // Ignore single-item translation failure
        }
      })
    );
  }

  return results.some(Boolean) ? results.map((v, i) => v || batch[i]) : null;
}

/**
 * Translates an array of Polish strings into targetLang, using persistent cache + batching.
 * Also usable directly by TTS when narrating in a non-Polish language.
 */
export async function translateStrings(
  strings: string[],
  targetLang: string,
  onBatchComplete?: () => void,
  signal?: AbortSignal
): Promise<string[]> {
  if (!targetLang || targetLang === 'pl' || strings.length === 0) {
    return strings;
  }

  const cache = getLangMap(targetLang);
  const now = Date.now();
  const toFetch: string[] = [];
  const waitInFlight: Promise<string | null>[] = [];

  for (const text of strings) {
    if (cache.has(text)) continue;
    const key = `${targetLang}::${text}`;
    const cooldownUntil = failedCooldowns.get(key);
    if (cooldownUntil && now < cooldownUntil) continue;
    const inflight = inFlightRequests.get(key);
    if (inflight) {
      waitInFlight.push(inflight);
    } else if (!toFetch.includes(text)) {
      toFetch.push(text);
    }
  }

  if (toFetch.length > 0 && !signal?.aborted) {
    // Split very long paragraphs into translatable pieces
    const splitMap = new Map<string, string[]>();
    const flatPieces: string[] = [];
    for (const text of toFetch) {
      const pieces = splitLongString(text, 750);
      if (pieces.length > 1) splitMap.set(text, pieces);
      for (const p of pieces) {
        if (!cache.has(p) && !flatPieces.includes(p)) {
          flatPieces.push(p);
        }
      }
    }

    // Group into efficient batches
    const batches: string[][] = [];
    let currentBatch: string[] = [];
    let currentChars = 0;
    for (const p of flatPieces) {
      if (currentBatch.length >= 14 || (currentChars + p.length > 1800 && currentBatch.length > 0)) {
        batches.push(currentBatch);
        currentBatch = [];
        currentChars = 0;
      }
      currentBatch.push(p);
      currentChars += p.length + 4;
    }
    if (currentBatch.length > 0) batches.push(currentBatch);

    let updatedAny = false;
    for (let i = 0; i < batches.length && !signal?.aborted; i += 2) {
      const pair = batches.slice(i, i + 2);
      await Promise.all(
        pair.map(async (batch) => {
          if (signal?.aborted) return;
          const reqPromise = fetchBatchTranslation(batch, targetLang, signal);
          batch.forEach((txt, idx) => {
            inFlightRequests.set(
              `${targetLang}::${txt}`,
              reqPromise.then((res) => (res ? res[idx] : null))
            );
          });

          try {
            const res = await reqPromise;
            if (res && !signal?.aborted) {
              let batchChanged = false;
              batch.forEach((txt, idx) => {
                const tr = res[idx];
                if (tr && tr.trim()) {
                  cache.set(txt, tr);
                  failedCooldowns.delete(`${targetLang}::${txt}`);
                  updatedAny = true;
                  batchChanged = true;
                } else {
                  failedCooldowns.set(`${targetLang}::${txt}`, Date.now() + FAILED_COOLDOWN_MS);
                }
              });

              splitMap.forEach((pieces, fullText) => {
                if (!cache.has(fullText) && pieces.every((p) => cache.get(p)?.trim())) {
                  cache.set(fullText, pieces.map((p) => cache.get(p)!.trim()).join(' '));
                  updatedAny = true;
                  batchChanged = true;
                }
              });

              if (batchChanged && onBatchComplete) {
                onBatchComplete();
              }
            } else if (!signal?.aborted) {
              batch.forEach((txt) => failedCooldowns.set(`${targetLang}::${txt}`, Date.now() + FAILED_COOLDOWN_MS));
            }
          } finally {
            batch.forEach((txt) => inFlightRequests.delete(`${targetLang}::${txt}`));
          }
        })
      );
    }

    if (updatedAny) {
      persistLangMap(targetLang);
    }
  }

  if (waitInFlight.length > 0 && !signal?.aborted) {
    await Promise.allSettled(waitInFlight);
    if (onBatchComplete) onBatchComplete();
  }

  return strings.map((s) => cache.get(s) ?? s);
}

/**
 * Attaches live DOM auto-translation to `rootEl`, matching the exact TreeWalker + MutationObserver
 * architecture used across wnr365.pages.dev.
 */
export function attachDomTranslator(
  rootEl: HTMLElement,
  targetLang: string,
  onTranslatingChange?: (busy: boolean) => void
): () => void {
  let disposed = false;
  let debounceTimer: number | null = null;
  let isMutatingDom = false;
  let isPassRunning = false;
  let needsRerun = false;
  const abortController = new AbortController();

  const restoreOriginalPolish = () => {
    isMutatingDom = true;
    try {
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const orig = originalNodeText.get(node);
        if (orig !== undefined && node.nodeValue !== orig) {
          node.nodeValue = orig;
          appliedNodeText.set(node, orig);
        }
        node = walker.nextNode();
      }
      rootEl.querySelectorAll('[placeholder], [title]').forEach((el) => {
        const origMap = originalElementAttrs.get(el);
        if (!origMap) return;
        for (const [attr, val] of Object.entries(origMap)) {
          if (el.getAttribute(attr) !== val) {
            el.setAttribute(attr, val);
          }
        }
      });
    } finally {
      isMutatingDom = false;
    }
  };

  if (!targetLang || targetLang === 'pl') {
    restoreOriginalPolish();
    onTranslatingChange?.(false);
    return () => {};
  }

  const runTranslationPass = async () => {
    if (disposed) return;
    if (isPassRunning) {
      needsRerun = true;
      return;
    }
    isPassRunning = true;

    try {
      const cache = getLangMap(targetLang);
      const textItems: { node: Node; orig: string; core: string }[] = [];
      const attrItems: { el: Element; attr: string; orig: string; core: string }[] = [];
      const uniqueStrings = new Set<string>();

      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const parent = node.parentElement;
        if (parent && !shouldSkipElement(parent)) {
          let orig = originalNodeText.get(node);
          const currentVal = node.nodeValue || '';
          const lastApplied = appliedNodeText.get(node);
          // If React updated the node text to a new Polish string, refresh original snapshot
          if (orig === undefined || (currentVal !== orig && currentVal !== lastApplied)) {
            orig = currentVal;
            originalNodeText.set(node, orig);
          }
          const core = orig.trim();
          if (isTranslatableString(core)) {
            textItems.push({ node, orig, core });
            uniqueStrings.add(core);
          }
        }
        node = walker.nextNode();
      }

      rootEl.querySelectorAll('input[placeholder], textarea[placeholder], [title]').forEach((el) => {
        if (shouldSkipElement(el)) return;
        let origMap = originalElementAttrs.get(el);
        if (!origMap) {
          origMap = {};
          originalElementAttrs.set(el, origMap);
        }
        for (const attr of ['placeholder', 'title']) {
          const val = el.getAttribute(attr);
          if (!val) continue;
          if (origMap[attr] === undefined) origMap[attr] = val;
          const core = origMap[attr].trim();
          if (isTranslatableString(core)) {
            attrItems.push({ el, attr, orig: origMap[attr], core });
            uniqueStrings.add(core);
          }
        }
      });

      const applyCached = () => {
        if (disposed) return;
        isMutatingDom = true;
        try {
          for (const item of textItems) {
            const tr = cache.get(item.core);
            const nextVal = tr ? preserveWhitespace(item.orig, tr) : item.orig;
            if (item.node.nodeValue !== nextVal) {
              item.node.nodeValue = nextVal;
            }
            appliedNodeText.set(item.node, nextVal);
          }
          for (const item of attrItems) {
            const nextVal = cache.get(item.core) || item.orig;
            if (item.el.getAttribute(item.attr) !== nextVal) {
              item.el.setAttribute(item.attr, nextVal);
            }
          }
        } finally {
          isMutatingDom = false;
        }
      };

      applyCached();

      const now = Date.now();
      const missing = Array.from(uniqueStrings).filter((str) => {
        if (cache.has(str)) return false;
        const cooldown = failedCooldowns.get(`${targetLang}::${str}`);
        return !cooldown || now >= cooldown;
      });

      if (missing.length > 0 && !disposed) {
        onTranslatingChange?.(true);
        try {
          await translateStrings(missing, targetLang, applyCached, abortController.signal);
        } finally {
          if (!disposed) onTranslatingChange?.(false);
        }
        if (!disposed) applyCached();
      }
    } finally {
      isPassRunning = false;
      if (needsRerun && !disposed) {
        needsRerun = false;
        schedulePass();
      }
    }
  };

  const schedulePass = () => {
    if (disposed || isMutatingDom) return;
    if (debounceTimer !== null) window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      debounceTimer = null;
      runTranslationPass().catch(() => onTranslatingChange?.(false));
    }, 90);
  };

  runTranslationPass().catch(() => onTranslatingChange?.(false));

  const observer = new MutationObserver((mutations) => {
    if (isMutatingDom || disposed) return;
    const relevant = mutations.some((m) => {
      if (m.type === 'characterData') {
        const parent = m.target.parentElement;
        return parent && !shouldSkipElement(parent);
      }
      if (m.addedNodes.length === 0) return false;
      const targetEl = m.target.nodeType === Node.ELEMENT_NODE ? (m.target as Element) : m.target.parentElement;
      return !shouldSkipElement(targetEl);
    });
    if (relevant) schedulePass();
  });

  observer.observe(rootEl, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  return () => {
    disposed = true;
    abortController.abort();
    observer.disconnect();
    if (debounceTimer !== null) window.clearTimeout(debounceTimer);
    onTranslatingChange?.(false);
  };
}
