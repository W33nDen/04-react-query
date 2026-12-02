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
  // Only the server supplies its environment token; the browser calls our API.
  serverToken?: string;
}

export async function fetchMovies({
  query,
  page,
  signal,
  serverToken,
}: FetchMoviesParams): Promise<MovieSearchResponse> {
  const url = serverToken
    ? 'https://api.themoviedb.org/3/search/movie'
    : '/api/movies';
  const { data } = await axios.get<MovieSearchResponse>(url, {
    params: { query, page },
    signal,
    ...(serverToken && {
      headers: { Authorization: `Bearer ${serverToken}` },
    }),
  });
  return data;
}
