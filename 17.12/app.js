import { fetchReportsPage } from "./api.js";

const LIMIT = 6;
const DEBOUNCE_MS = 400;

const searchInput = document.getElementById("searchInput");
const statusEl = document.getElementById("status");
const gridEl = document.getElementById("grid");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const pageInfo = document.getElementById("pageInfo");

const state = {
  query: "",
  page: 1,
  totalPages: 1,
};

let controller = null;
let debounceTimer = null;

function setStatus(text, isError = false, onRetry = null) {
  statusEl.textContent = text;
  statusEl.className = isError ? "status error" : "status";

  if (onRetry) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Повторить";
    btn.style.marginLeft = "8px";
    btn.addEventListener("click", onRetry);
    statusEl.appendChild(btn);
  }
}

// Блокировка кнопок на границах (первая/последняя страница)
function updatePager() {
  pageInfo.textContent = `Страница ${state.page} из ${state.totalPages}`;
  prevBtn.disabled = state.page <= 1;
  nextBtn.disabled = state.page >= state.totalPages;
}

function formatDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" });
}

function renderCards(items) {
  gridEl.replaceChildren();
  const fragment = document.createDocumentFragment();

  for (const item of items) {
    const card = document.createElement("div");
    card.className = "card";

    const title = document.createElement("strong");
    title.textContent = item.title ?? "Без названия";

    const site = document.createElement("div");
    site.className = "meta";
    site.textContent = `Источник: ${item.news_site ?? "—"}`;

    const published = document.createElement("div");
    published.className = "meta";
    published.textContent = `Опубликовано: ${formatDate(item.published_at)}`;

    card.append(title, site, published);
    fragment.appendChild(card);
  }

  gridEl.appendChild(fragment);
}

async function loadPage() {
  // Отменяем предыдущий незавершённый запрос
  if (controller) controller.abort();
  const current = new AbortController();
  controller = current;

  setStatus("Загрузка...");
  prevBtn.disabled = true;
  nextBtn.disabled = true;

  try {
    const { items, total, fromCache } = await fetchReportsPage({
      query: state.query,
      page: state.page,
      limit: LIMIT,
      signal: current.signal,
    });

    // Игнорируем устаревший ответ
    if (controller !== current) return;

    state.totalPages = Math.max(1, Math.ceil(total / LIMIT));
    updatePager();

    if (items.length === 0) {
      gridEl.replaceChildren();
      setStatus("Ничего не найдено");
      return;
    }

    renderCards(items);
    const sourceLabel = fromCache ? "из кэша" : "с сервера";
    setStatus(`Показано ${items.length} из ${total} (${sourceLabel})`);
  } catch (err) {
    // Отмена новым действием пользователя — не ошибка
    if (err.name === "AbortError" || controller !== current) return;

    updatePager();
    const message = err.message.startsWith("Ошибка")
      ? err.message
      : "Сетевая ошибка. Проверьте подключение.";
    setStatus(message, true, loadPage);
  }
}

prevBtn.addEventListener("click", () => {
  if (state.page > 1) {
    state.page -= 1;
    loadPage();
  }
});

nextBtn.addEventListener("click", () => {
  if (state.page < state.totalPages) {
    state.page += 1;
    loadPage();
  }
});

// Живой поиск: debounce 400 мс, при смене запроса — сброс на 1-ю страницу
searchInput.addEventListener("input", (e) => {
  clearTimeout(debounceTimer);
  const query = e.target.value.trim();

  debounceTimer = setTimeout(() => {
    if (query === state.query) return;
    state.query = query;
    state.page = 1;
    state.totalPages = 1;
    loadPage();
  }, DEBOUNCE_MS);
});

loadPage();
