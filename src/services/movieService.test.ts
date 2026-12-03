import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Movie } from '../types/movie';

const get = vi.hoisted(() => vi.fn());

vi.mock('axios', () => ({
  default: { get },
}));

const { fetchMovies } = await import('./movieService');

const movie: Movie = {
  id: 1,
  poster_path: null,
  backdrop_path: null,
  title: 'Dune',
  overview: 'A desert adventure.',
  release_date: '2021-10-22',
  vote_average: 8.1,
};

describe('fetchMovies', () => {
  beforeEach(() => {
    get.mockReset();
  });

  afterEach(() => vi.unstubAllEnvs());

  test('requests TMDB directly with the browser token', async () => {
    get.mockResolvedValue({ data: { results: [movie] } });
    const signal = new AbortController().signal;
    vi.stubEnv('VITE_TMDB_READ_ACCESS_TOKEN', 'test-browser-token');

    await expect(
      fetchMovies({ query: 'dune', page: 1, signal }),
    ).resolves.toEqual({
      results: [movie],
    });
    expect(get).toHaveBeenCalledWith(
      'https://api.themoviedb.org/3/search/movie',
      {
        params: { query: 'dune', page: 1 },
        signal,
        headers: { Authorization: 'Bearer test-browser-token' },
      },
    );
  });

  test('throws a clear error when the browser token is missing', async () => {
    vi.stubEnv('VITE_TMDB_READ_ACCESS_TOKEN', '');

    await expect(fetchMovies({ query: 'dune', page: 1 })).rejects.toThrow(
      'TMDB browser configuration is missing',
    );
    expect(get).not.toHaveBeenCalled();
  });

  test('uses the server token as a Bearer header for the TMDB request', async () => {
    get.mockResolvedValue({ data: { results: [movie] } });
    vi.stubEnv('TMDB_READ_ACCESS_TOKEN', 'test-token');

    await fetchMovies({ query: 'dune', page: 2, server: true });

    expect(get).toHaveBeenCalledWith(
      'https://api.themoviedb.org/3/search/movie',
      {
        params: { query: 'dune', page: 2 },
        signal: undefined,
        headers: { Authorization: 'Bearer test-token' },
      },
    );
  });

  test('propagates cancellation errors to the caller', async () => {
    const cancellation = new Error('cancelled');
    get.mockRejectedValue(cancellation);
    vi.stubEnv('VITE_TMDB_READ_ACCESS_TOKEN', 'test-browser-token');
    await expect(fetchMovies({ query: 'dune', page: 1 })).rejects.toBe(
      cancellation,
    );
  });
});
