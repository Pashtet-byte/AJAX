// app.js — интерфейс; импортирует функции из api.js
import { getAnime, createUser } from './api.js';

const $ = (id) => document.getElementById(id);

/* ---------- Задание 1: каталог аниме ---------- */
let page = 1;
let hasNext = true;
let loading = false;

function setLoading(state) {
  loading = state;
  $('prev').disabled = state || page <= 1;
  $('next').disabled = state || !hasNext;
}

async function loadAnime() {
  setLoading(true);
  const list = $('anime-list');
  list.innerHTML = '<p class="msg">Загрузка…</p>';
  try {
    const json = await getAnime(page);
    hasNext = json.pagination?.has_next_page ?? false;
    $('page-info').textContent = `Страница ${page}` +
      (json.pagination?.last_visible_page ? ` из ${json.pagination.last_visible_page}` : '');
    list.innerHTML = '';
    json.data.forEach((a) => {
      const card = document.createElement('article');
      card.className = 'card';
      const img = document.createElement('img');
      img.src = a.images?.jpg?.image_url ?? '';
      img.alt = a.title;
      const h = document.createElement('h3');
      h.textContent = a.title;
      const p = document.createElement('p');
      p.textContent = `Рейтинг: ${a.score ?? '—'} · Эпизодов: ${a.episodes ?? '—'}`;
      card.append(img, h, p);
      list.append(card);
    });
  } catch (err) {
    list.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'msg error';
    box.textContent = `Не удалось загрузить каталог (${err.message}). `;
    const retry = document.createElement('button');
    retry.textContent = 'Повторить';
    retry.addEventListener('click', loadAnime);
    box.append(retry);
    list.append(box);
  } finally {
    setLoading(false);
  }
}

$('prev').addEventListener('click', () => { if (!loading && page > 1) { page--; loadAnime(); } });
$('next').addEventListener('click', () => { if (!loading && hasNext) { page++; loadAnime(); } });

/* ---------- Задание 2: создание пользователя ---------- */
$('user-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const btn = form.querySelector('button[type="submit"]');
  const status = $('status');
  const data = Object.fromEntries(new FormData(form));
  data.age = Number(data.age);

  btn.disabled = true;
  status.className = 'msg';
  status.textContent = 'Отправка…';
  try {
    const user = await createUser(data);
    status.className = 'msg ok';
    status.textContent = `Пользователь создан. id: ${user.id}, ${user.firstName} ${user.lastName}`;
    form.reset();
  } catch (err) {
    status.className = 'msg error';
    status.textContent = `Ошибка: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
});

loadAnime();
