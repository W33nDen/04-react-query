import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import axios from 'axios';
import handler from '../../api/movies';

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    isAxiosError: (error: unknown) =>
      typeof error === 'object' && error !== null && 'isAxiosError' in error,
  },
}));

function createResponse() {
  const res = {
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  return res;
}

describe('movies API', () => {
  beforeEach(() => {
    vi.mocked(axios.get).mockReset();
    vi.stubEnv('TMDB_READ_ACCESS_TOKEN', 'test-server-token');
  });

  afterEach(() => vi.unstubAllEnvs());

  test('calls TMDB using the server environment token', async () => {
    const data = { page: 2, results: [], total_pages: 2, total_results: 0 };
    vi.mocked(axios.get).mockResolvedValue({ data });
    const res = createResponse();

    await handler(
      { method: 'GET', query: { query: ' dune ', page: '2' } },
      res,
    );

    expect(axios.get).toHaveBeenCalledWith(
      'https://api.themoviedb.org/3/search/movie',
      {
        params: { query: 'dune', page: 2 },
        signal: undefined,
        headers: { Authorization: 'Bearer test-server-token' },
      },
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(data);
  });

  test('rejects invalid search parameters without calling TMDB', async () => {
    const res = createResponse();
    await handler({ method: 'GET', query: { query: '', page: '1' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(axios.get).not.toHaveBeenCalled();
  });

  test('returns an error when the server token is missing', async () => {
    vi.stubEnv('TMDB_READ_ACCESS_TOKEN', '');
    const res = createResponse();
    await handler({ method: 'GET', query: { query: 'Dune' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(axios.get).not.toHaveBeenCalled();
  });

  test('does not disclose a rejected upstream token', async () => {
    vi.mocked(axios.get).mockRejectedValue({
      isAxiosError: true,
      response: { status: 401 },
    });
    const res = createResponse();
    await handler({ method: 'GET', query: { query: 'Dune' } }, res);
    expect(res.status).toHaveBeenCalledWith(502);
    expect(res.json).toHaveBeenCalledWith({ error: 'Unable to fetch movies' });
  });
});
