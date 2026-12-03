# Пошук фільмів

Домашнє завдання №4 GoIT: пошук фільмів у TMDB на React 19, TypeScript та Vite. Основний клієнтський запит виконується безпосередньо до TMDB; `/api/movies` збережено як сумісний серверний endpoint.

## Можливості

Пошук за назвою, галерея постерів і модальне вікно з описом, датою виходу та рейтингом. Передбачено індикатор завантаження, повідомлення про помилки й порожні результати, пагінацію та локальну заглушку для відсутніх зображень. Модальне вікно закривається кнопкою, клавішею Escape або кліком на фон; прокручування сторінки на цей час заблоковано.

## Локальний запуск

Потрібна Node.js `^20.19.0` або `>=22.12.0`.

```bash
npm ci
cp .env.example .env
```

У `.env` замініть приклади власним **TMDB API Read Access Token**:

```dotenv
VITE_TMDB_READ_ACCESS_TOKEN=your_tmdb_bearer_token_here
TMDB_READ_ACCESS_TOKEN=your_tmdb_bearer_token_here
```

Токен можна отримати в [налаштуваннях API TMDB](https://www.themoviedb.org/settings/api). Після цього запустіть:

```bash
npm run dev
```

Для цього навчального проєкту браузерний запит до TMDB використовує `VITE_TMDB_READ_ACCESS_TOKEN`. Змінні з префіксом `VITE_` вбудовуються у Vite browser bundle, тому цей Read Access Token є публічним і не повинен розглядатися як секрет. Не використовуйте такий підхід для приватних production-ключів.

Вбудований Vite middleware і Vercel serverless-функція `/api/movies` залишаються сумісним endpoint. Він викликає `fetchMovies` у серверному режимі та використовує `TMDB_READ_ACCESS_TOKEN` без префікса `VITE_`, якщо потрібен серверний проксі-режим. Не комітьте `.env`: він уже доданий у `.gitignore`.

## Структура

- `App` керує результатами, станами запиту, вибраним фільмом і пагінацією.
- `api/movies.ts` — сумісний Vercel serverless endpoint із валідацією `query` і `page`, який запускає сервіс у серверному режимі.
- `src/services/movieService.ts` містить інтерфейс відповіді й типізовану функцію Axios: браузер звертається безпосередньо до TMDB з публічним `VITE_` Bearer-токеном, а серверний режим використовує `TMDB_READ_ACCESS_TOKEN`.
- `SearchBar`, `MovieGrid`, `Loader`, `ErrorMessage` відповідають за інтерфейс і стани.
- `MovieModal` використовує `createPortal` і прибирає глобальні обробники після закриття.
- `src/types/movie.ts` містить спільний тип фільму.

Стилізація — CSS Modules із [навчального репозиторію](https://github.com/goitacademy/react-movies-styles), глобальна нормалізація — `modern-normalize`.

## Перевірки

```bash
npm run build
npm run lint
npm run format:check
npm test
```

Vitest і Testing Library перевіряють форму, життєвий цикл пошуку, скасування запитів, перемикання та скидання сторінок, помилки, модальне вікно й HTTP-сервіс. Тести не потребують реального токена.

## Налаштування Vercel

Для Vercel у клієнтському навчальному режимі додайте `VITE_TMDB_READ_ACCESS_TOKEN`; пам’ятайте, що він буде вбудований у клієнтську збірку й публічно доступний. Для сумісного serverless endpoint додайте також `TMDB_READ_ACCESS_TOKEN` у **Settings → Environment Variables** для потрібних середовищ і використовуйте команду збірки `npm run build`.

Для локального продакшен-збірки використовуйте `npm run preview` після `npm run build`; serverless endpoint у цьому режимі потребує Vercel runtime, тоді як звичайний `npm run dev` має вбудований middleware.
