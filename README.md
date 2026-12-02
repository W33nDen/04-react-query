# Пошук фільмів

Домашнє завдання №4 GoIT: пошук фільмів у TMDB на React 19, TypeScript та Vite з серверним API-проксі.

## Можливості

Пошук за назвою, галерея постерів і модальне вікно з описом, датою виходу та рейтингом. Передбачено індикатор завантаження, повідомлення про помилки й порожні результати, пагінацію та локальну заглушку для відсутніх зображень. Модальне вікно закривається кнопкою, клавішею Escape або кліком на фон; прокручування сторінки на цей час заблоковано.

## Локальний запуск

Потрібна Node.js `^20.19.0` або `>=22.12.0`.

```bash
npm ci
cp .env.example .env
```

У `.env` замініть приклад власним **TMDB API Read Access Token**:

```dotenv
TMDB_READ_ACCESS_TOKEN=your_tmdb_bearer_token_here
```

Токен можна отримати в [налаштуваннях API TMDB](https://www.themoviedb.org/settings/api). Після цього запустіть:

```bash
npm run dev
```

Вбудований Vite middleware обробляє `/api/movies` локально. Фронтенд звертається тільки до same-origin `/api/movies`; серверний `api/movies.ts` викликає `fetchMovies` у серверному режимі. Тоді сервіс читає токен зі змінної оточення й надсилає запит до TMDB із заголовком `Authorization: Bearer ...`. Токен не має префікса `VITE_` і не потрапляє до браузерної збірки. Не комітьте `.env`: він уже доданий у `.gitignore`.

## Структура

- `App` керує результатами, станами запиту, вибраним фільмом і пагінацією.
- `api/movies.ts` — Vercel serverless endpoint із валідацією `query` і `page`, який запускає сервіс у серверному режимі.
- `src/services/movieService.ts` містить інтерфейс відповіді й типізовану функцію Axios: браузер звертається до same-origin API, а сервер — до TMDB з Bearer-авторизацією.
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

Для Vercel додайте `TMDB_READ_ACCESS_TOKEN` у **Settings → Environment Variables** для потрібних середовищ і використовуйте команду збірки `npm run build`. Не додавайте токен як `VITE_*`: змінні з таким префіксом вбудовуються у клієнтську збірку.

Для локального продакшен-збірки використовуйте `npm run preview` після `npm run build`; serverless endpoint у цьому режимі потребує Vercel runtime, тоді як звичайний `npm run dev` має вбудований middleware.
