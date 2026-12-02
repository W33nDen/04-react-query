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
  // Browser calls the local API; only the server reads the secret from env.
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
    : undefined;

  if (server && !token) {
    throw new Error('TMDB server configuration is missing');
  }

  const url = server
    ? 'https://api.themoviedb.org/3/search/movie'
    : '/api/movies';
  const { data } = await axios.get<MovieSearchResponse>(url, {
    params: { query, page },
    signal,
    ...(token && {
      headers: { Authorization: `Bearer ${token}` },
    }),
  });
  return data;
}
