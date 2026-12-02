import axios from 'axios';
import type { MovieSearchResponse } from '../types/movie';

export interface FetchMoviesParams {
  query: string;
  page: number;
  signal?: AbortSignal;
}

export async function fetchMovies({
  query,
  page,
  signal,
}: FetchMoviesParams): Promise<MovieSearchResponse> {
  const { data } = await axios.get<MovieSearchResponse>('/api/movies', {
    params: { query, page },
    signal,
  });
  return data;
}
