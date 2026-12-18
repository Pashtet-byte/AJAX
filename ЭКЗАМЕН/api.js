// api.js — слой работы с сетью (экспортируемые функции)
const JIKAN = 'https://api.jikan.moe/v4/anime?limit=6&page=';
const DUMMY = 'https://dummyjson.com/users/add';

async function request(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function getAnime(page = 1) {
  return request(`${JIKAN}?limit=6&page=${page}`);
}

export function createUser(data) {
  return request(DUMMY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }, // для X-Request-ID см. теорию (вопрос 2)
    body: JSON.stringify(data),
  });
}
