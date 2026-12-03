import axios from 'axios';
import type { Movie } from '../types/movie.ts';

export interface MovieSearchResponse {
  page: number;
  results: Movie[];
  total_pages: number;
  total_results: number;
}

export interface FetchMoviesParams {
  query: string;
  page: number;
  signal?: AbortSignal;
  server?: boolean;
}

export async function fetchMovies({
  query,
  page,
  signal,
  server = false,
}: FetchMoviesParams): Promise<MovieSearchResponse> {
  const token = server
    ? (globalThis as { process?: { env?: Record<string, string> } }).process
        ?.env?.TMDB_READ_ACCESS_TOKEN
    : import.meta.env.VITE_TMDB_READ_ACCESS_TOKEN;

  if (!token) {
    throw new Error(
      server
        ? 'TMDB server configuration is missing'
        : 'TMDB browser configuration is missing',
    );
  }

  const { data } = await axios.get<MovieSearchResponse>(
    'https://api.themoviedb.org/3/search/movie',
    {
      params: { query, page },
      signal,
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return data;
}
