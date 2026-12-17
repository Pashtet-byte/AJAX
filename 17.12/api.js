// Слой данных: только сеть и кэш, без обращений к DOM.
const BASE_URL = "https://api.spaceflightnewsapi.net/v4/reports/";

// Кэш загруженных страниц: ключ "запрос|страница|лимит"
const cache = new Map();

export async function fetchReportsPage({
  query = "",
  page = 1,
  limit = 6,
  signal,
} = {}) {
  const offset = (page - 1) * limit;
  const cacheKey = `${query}|${page}|${limit}`;

  // Повторный HTTP-запрос для уже загруженной страницы не отправляется
  if (cache.has(cacheKey)) {
    return { ...cache.get(cacheKey), fromCache: true };
  }

  const params = new URLSearchParams({ limit, offset });
  if (query) params.set("search", query);

  const response = await fetch(`${BASE_URL}?${params}`, { signal });

  if (!response.ok) {
    const kind = response.status >= 500 ? "сервера" : "запроса";
    throw new Error(`Ошибка ${kind}: HTTP ${response.status}`);
  }

  const data = await response.json();
  const result = {
    items: Array.isArray(data.results) ? data.results : [],
    total: Number(data.count) || 0,
  };

  // В кэш попадают только успешные ответы
  cache.set(cacheKey, result);
  return { ...result, fromCache: false };
}

export function clearCache() {
  cache.clear();
}
