
const BASE_URL = "https://dummyjson.com";

const postsContainer = document.getElementById("posts");
const profileElement = document.getElementById("profile");
const statusElement = document.getElementById("status");

const postForm = document.getElementById("postForm");
const postTitle = document.getElementById("postTitle");
const submitBtn = document.getElementById("submitBtn");
const reloadProfileBtn = document.getElementById("reloadProfile");

// Универсальная функция запросов к API
async function apiRequest(url, options = {}) {
    let response;

    try {
        response = await fetch(url, {
            ...options,
            signal: AbortSignal.timeout(15000)
        });
    } catch (error) {
        if (error.name === "TimeoutError" ||
            error.name === "AbortError") {
            throw new Error("Сервер не ответил за 15 секунд.");
        }

        throw new Error(
            "Ошибка сети. Проверь подключение к интернету."
        );
    }

    const text = await response.text();

    let data = null;

    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        throw new Error("Сервер вернул некорректный ответ.");
    }

    if (!response.ok) {
        throw new Error(
            data?.message || `Ошибка сервера: ${response.status}`
        );
    }

    return data;
}

// Вывод сообщений
function setStatus(message, isError = false) {
    statusElement.textContent = message;
    statusElement.classList.toggle("error", isError);
}

// Создание карточки поста
function createPostElement(post) {
    const card = document.createElement("div");
    card.className = "post";
    card.dataset.id = post.id;

    const title = document.createElement("h3");
    title.textContent = post.title;

    const body = document.createElement("p");
    body.textContent = post.body || "Описание отсутствует";

    const editButton = document.createElement("button");
    editButton.textContent = "Редактировать";

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Удалить";
    deleteButton.className = "delete-btn";

    // Изменение заголовка через PATCH
    editButton.addEventListener("click", async () => {
        const newTitle = prompt(
            "Введите новый заголовок:",
            title.textContent
        );

        if (!newTitle || !newTitle.trim()) {
            return;
        }

        const oldTitle = title.textContent;
        const updatedTitle = newTitle.trim();

        title.textContent = updatedTitle;
        editButton.disabled = true;

        try {
            await apiRequest(`${BASE_URL}/posts/${post.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: updatedTitle
                })
            });

            setStatus("Пост успешно обновлен.");

        } catch (error) {
            title.textContent = oldTitle;

            setStatus(error.message, true);
            console.error("Ошибка обновления:", error);

        } finally {
            editButton.disabled = false;
        }
    });

    // Удаление поста через DELETE
    deleteButton.addEventListener("click", async () => {
        if (!confirm("Удалить этот пост?")) {
            return;
        }

        deleteButton.disabled = true;

        try {
            await apiRequest(`${BASE_URL}/posts/${post.id}`, {
                method: "DELETE"
            });

            card.remove();
            setStatus("Пост успешно удален.");

        } catch (error) {
            setStatus(error.message, true);
            console.error("Ошибка удаления:", error);

            deleteButton.disabled = false;
        }
    });

    card.append(title, body, editButton, deleteButton);

    return card;
}

// Загрузка постов
async function loadPosts() {
    try {
        const data = await apiRequest(
            `${BASE_URL}/posts/user/3`
        );

        postsContainer.replaceChildren();

        if (!data.posts || data.posts.length === 0) {
            postsContainer.textContent = "Посты не найдены.";
            return;
        }

        data.posts.forEach(post => {
            postsContainer.append(createPostElement(post));
        });

    } catch (error) {
        postsContainer.textContent = "Не удалось загрузить посты.";

        console.error("Ошибка загрузки постов:", error);

        throw error;
    }
}

// Загрузка профиля
async function loadProfile() {
    profileElement.textContent = "Загрузка профиля...";

    try {
        const user = await apiRequest(
            `${BASE_URL}/users/3`
        );

        profileElement.textContent =
            `${user.firstName} ${user.lastName}, ${user.email}`;

    } catch (error) {
        profileElement.textContent =
            "Профиль пользователя временно недоступен";

        console.error("Ошибка загрузки профиля:", error);

        throw error;
    }
}

// Добавление нового поста через POST
postForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = postTitle.value.trim();

    if (!title) {
        setStatus("Введите заголовок поста.", true);
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Добавление...";

    try {
        const newPost = await apiRequest(
            `${BASE_URL}/posts/add`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: title,
                    userId: 3
                })
            }
        );

        const card = createPostElement({
            ...newPost,
            body: ""
        });

        postsContainer.prepend(card);

        postForm.reset();

        setStatus("Пост успешно добавлен!");

    } catch (error) {
        console.error("Ошибка добавления:", error);
        setStatus(error.message, true);

    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Добавить пост";
    }
});

// Повторная загрузка профиля
reloadProfileBtn.addEventListener("click", () => {
    loadProfile().catch(() => {});
});

// Параллельная загрузка данных
async function init() {
    setStatus("Загрузка данных...");

    const results = await Promise.allSettled([
        loadPosts(),
        loadProfile()
    ]);

    const postsLoaded = results[0].status === "fulfilled";
    const profileLoaded = results[1].status === "fulfilled";

    if (postsLoaded && profileLoaded) {
        setStatus("Все данные успешно загружены.");
    } else if (postsLoaded) {
        setStatus("Посты загружены, но профиль недоступен.", true);
    } else if (profileLoaded) {
        setStatus("Профиль загружен, но посты недоступны.", true);
    } else {
        setStatus("Не удалось загрузить данные.", true);
    }
}

// Запуск приложения
init();
