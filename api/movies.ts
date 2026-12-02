import axios from 'axios';
import type { MovieSearchResponse } from '../src/types/movie.ts';

interface ApiRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

function getQueryValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function getPage(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const page = Number(value);
  return page >= 1 && page <= 500 ? page : null;
}

export default async function handler(
  req: ApiRequest,
  res: ApiResponse,
): Promise<void> {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const query = getQueryValue(req.query?.query).trim();
  const page = getPage(getQueryValue(req.query?.page) || '1');

  if (!query || query.length > 100 || page === null) {
    res.status(400).json({ error: 'A valid query and page are required' });
    return;
  }

  const token = (globalThis as { process?: { env?: Record<string, string> } })
    .process?.env?.TMDB_READ_ACCESS_TOKEN;

  if (!token) {
    res.status(500).json({ error: 'TMDB server configuration is missing' });
    return;
  }

  try {
    const { data } = await axios.get<MovieSearchResponse>(
      'https://api.themoviedb.org/3/search/movie',
      {
        headers: { Authorization: `Bearer ${token}` },
        params: { query, page },
      },
    );
    res.status(200).json(data);
  } catch (error) {
    const status =
      axios.isAxiosError(error) && error.response?.status === 401 ? 502 : 500;
    res.status(status).json({ error: 'Unable to fetch movies' });
  }
}
