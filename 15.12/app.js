const API_URL = "https://restcountries.conventus.de/v3.1/capital/";

const input = document.getElementById("searchInput");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");

let currentController = null;
let debounceTimer = null;

// Изменение состояния интерфейса
function setStatus(text, isError = false, onRetry = null) {
    statusEl.textContent = text;
    statusEl.className = isError ? "status error" : "status";

    if (onRetry) {
        const btn = document.createElement("button");
        btn.textContent = "Повторить";
        btn.addEventListener("click", onRetry);
        statusEl.appendChild(btn);
    }
}

// Отображение найденных стран
function renderCountries(countries) {
    resultsEl.replaceChildren();

    if (countries.length === 0) {
        setStatus("Ничего не найдено");
        return;
    }

    setStatus(`Найдено стран: ${countries.length}`);

    const fragment = document.createDocumentFragment();

    for (const country of countries) {
        const card = document.createElement("div");
        card.className = "card";

        const title = document.createElement("h3");
        title.textContent = country.name?.common || "Неизвестно";

        const region = document.createElement("p");
        region.textContent = `Регион: ${country.region || "Нет данных"}`;

        const area = document.createElement("p");
        area.textContent = `Площадь: ${
            country.area ?? "Нет данных"
        } км²`;

        card.append(title, region, area);
        fragment.appendChild(card);
    }

    resultsEl.appendChild(fragment);
}

// Получение данных с сервера
async function fetchCountries(query) {
    // Отмена предыдущего запроса
    if (currentController) {
        currentController.abort();
    }

    const controller = new AbortController();
    currentController = controller;

    let isTimeout = false;

    // Таймаут 5 секунд
    const timeoutId = setTimeout(() => {
        isTimeout = true;
        controller.abort();
    }, 5000);

    resultsEl.replaceChildren();
    setStatus("Загрузка...");

    try {
        const url = `${API_URL}${encodeURIComponent(query)}`;

        const response = await fetch(url, {
            method: "GET",
            signal: controller.signal
        });

        // Проверка актуальности запроса
        if (currentController !== controller) return;

        // Если страна не найдена
        if (response.status === 404) {
            renderCountries([]);
            return;
        }

        // Проверка HTTP-ошибок
        if (!response.ok) {
            throw new Error(`Ошибка сервера: HTTP ${response.status}`);
        }

        const data = await response.json();

        if (currentController !== controller) return;

        renderCountries(data);

    } catch (err) {

        // Игнорирование устаревших запросов
        if (currentController !== controller) return;

        // Обработка таймаута
        if (isTimeout) {
            setStatus(
                "Сервер не ответил за 5 секунд. Попробуйте еще раз.",
                true,
                () => fetchCountries(query)
            );
        }

        // Обработка отмены запроса
        else if (err.name === "AbortError") {
            return;
        }

        // Обработка остальных ошибок
        else {
            const message = err.message.startsWith("Ошибка сервера")
                ? err.message
                : "Ошибка сети. Проверьте подключение к интернету.";

            setStatus(
                message,
                true,
                () => fetchCountries(query)
            );
        }

    } finally {
        clearTimeout(timeoutId);

        if (currentController === controller) {
            currentController = null;
        }
    }
}

// Обработка ввода пользователя
input.addEventListener("input", (e) => {
    const query = e.target.value.trim();

    // Сброс задержки
    clearTimeout(debounceTimer);

    // Отмена предыдущего запроса при новом вводе
    if (currentController) {
        currentController.abort();
        currentController = null;
    }

    // Если поле пустое
    if (!query) {
        resultsEl.replaceChildren();
        setStatus("Введите название столицы для поиска");
        return;
    }

    // Debounce 400 мс
    debounceTimer = setTimeout(() => {
        fetchCountries(query);
    }, 400);
});