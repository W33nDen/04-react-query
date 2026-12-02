import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import type { Movie } from '../../types/movie';
import {
  fetchMovies,
  type MovieSearchResponse,
} from '../../services/movieService';

const mockedToast = vi.hoisted(() => vi.fn());

vi.mock('../../services/movieService', () => ({
  fetchMovies: vi.fn(),
}));
vi.mock('react-hot-toast', () => ({ default: mockedToast }));

const mockedFetchMovies = vi.mocked(fetchMovies);
const movie: Movie = {
  id: 1,
  poster_path: '/poster.jpg',
  backdrop_path: '/backdrop.jpg',
  title: 'Dune',
  overview: 'A desert adventure.',
  release_date: '2021-10-22',
  vote_average: 8.1,
};

beforeEach(() => {
  mockedFetchMovies.mockReset();
  mockedToast.mockReset();
});

describe('App search lifecycle', () => {
  const renderApp = () =>
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <App />
      </QueryClientProvider>,
    );

  test('shows loading, then results, and clears old results for a new search', async () => {
    const user = userEvent.setup();
    let resolveFirst: (value: MovieSearchResponse) => void = () => undefined;
    const first = new Promise<MovieSearchResponse>((resolve) => {
      resolveFirst = resolve;
    });
    mockedFetchMovies.mockReturnValueOnce(first).mockResolvedValueOnce({
      page: 1,
      results: [],
      total_pages: 1,
      total_results: 0,
    });
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <App />
      </QueryClientProvider>,
    );
    const input = screen.getByPlaceholderText('Search movies...');

    await user.type(input, 'dune');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      screen.getByText('Loading movies, please wait...'),
    ).toBeInTheDocument();
    resolveFirst({
      page: 1,
      results: [movie],
      total_pages: 1,
      total_results: 1,
    });
    await screen.findByRole('heading', { name: 'Dune' });

    await user.clear(input);
    await user.type(input, 'unknown');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      screen.queryByRole('heading', { name: 'Dune' }),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Dune' }),
      ).not.toBeInTheDocument(),
    );
    expect(mockedFetchMovies).toHaveBeenLastCalledWith(
      expect.objectContaining({
        query: 'unknown',
        signal: expect.any(AbortSignal),
      }),
    );
  });

  test('ignores an older response when searches overlap', async () => {
    const user = userEvent.setup();
    let resolveFirst: (value: MovieSearchResponse) => void = () => undefined;
    const first = new Promise<MovieSearchResponse>((resolve) => {
      resolveFirst = resolve;
    });
    mockedFetchMovies.mockReturnValueOnce(first).mockResolvedValueOnce({
      page: 1,
      results: [movie],
      total_pages: 1,
      total_results: 1,
    });
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <App />
      </QueryClientProvider>,
    );
    const input = screen.getByPlaceholderText('Search movies...');

    await user.type(input, 'old');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await user.clear(input);
    await user.type(input, 'new');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('heading', { name: 'Dune' });

    resolveFirst({
      page: 1,
      results: [{ ...movie, id: 2, title: 'Old result' }],
      total_pages: 1,
      total_results: 1,
    });
    await waitFor(() =>
      expect(screen.queryByText('Old result')).not.toBeInTheDocument(),
    );
  });

  test('shows a toast for an empty response and an error message for failures', async () => {
    const user = userEvent.setup();
    mockedFetchMovies
      .mockResolvedValueOnce({
        page: 1,
        results: [],
        total_pages: 1,
        total_results: 0,
      })
      .mockRejectedValue(new Error('offline'));
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <App />
      </QueryClientProvider>,
    );
    const input = screen.getByPlaceholderText('Search movies...');

    await user.type(input, 'missing');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() =>
      expect(mockedToast).toHaveBeenCalledWith(
        'No movies found for your request.',
      ),
    );
    expect(screen.queryByRole('list')).not.toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'failure');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      await screen.findByText('There was an error, please try again...'),
    ).toBeInTheDocument();
  });

  test('aborts the active request when unmounted', async () => {
    const user = userEvent.setup();
    mockedFetchMovies.mockReturnValue(
      new Promise<MovieSearchResponse>(() => undefined),
    );
    const { unmount } = render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <App />
      </QueryClientProvider>,
    );
    await user.type(screen.getByPlaceholderText('Search movies...'), 'dune');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const signal = mockedFetchMovies.mock.calls[0][0].signal;
    expect(signal).toBeDefined();
    unmount();
    expect(signal?.aborted).toBe(true);
  });

  test('requests page two when the second pagination control is selected', async () => {
    const user = userEvent.setup();
    mockedFetchMovies.mockResolvedValue({
      page: 1,
      results: [movie],
      total_pages: 2,
      total_results: 2,
    });
    renderApp();
    await user.type(screen.getByPlaceholderText('Search movies...'), 'dune');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('heading', { name: 'Dune' });

    await user.click(screen.getByRole('button', { name: 'Page 2' }));

    await waitFor(() =>
      expect(mockedFetchMovies).toHaveBeenLastCalledWith(
        expect.objectContaining({ query: 'dune', page: 2 }),
      ),
    );
  });

  test('keeps the current results visible while loading another page', async () => {
    const user = userEvent.setup();
    let resolvePageTwo: (value: MovieSearchResponse) => void = () => undefined;
    const pageTwo = new Promise<MovieSearchResponse>((resolve) => {
      resolvePageTwo = resolve;
    });
    mockedFetchMovies
      .mockResolvedValueOnce({
        page: 1,
        results: [movie],
        total_pages: 2,
        total_results: 2,
      })
      .mockReturnValueOnce(pageTwo);
    renderApp();
    await user.type(screen.getByPlaceholderText('Search movies...'), 'dune');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('heading', { name: 'Dune' });

    await user.click(screen.getByRole('button', { name: 'Page 2' }));

    expect(screen.getByRole('heading', { name: 'Dune' })).toBeInTheDocument();
    expect(
      screen.queryByText('Loading movies, please wait...'),
    ).not.toBeInTheDocument();

    resolvePageTwo({
      page: 2,
      results: [{ ...movie, id: 2, title: 'Dune: Part Two' }],
      total_pages: 2,
      total_results: 2,
    });
    await screen.findByRole('heading', { name: 'Dune: Part Two' });
  });

  test('resets pagination to page one for a new query', async () => {
    const user = userEvent.setup();
    mockedFetchMovies.mockResolvedValue({
      page: 1,
      results: [movie],
      total_pages: 2,
      total_results: 2,
    });
    renderApp();
    const input = screen.getByPlaceholderText('Search movies...');
    await user.type(input, 'dune');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('heading', { name: 'Dune' });
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    await waitFor(() =>
      expect(mockedFetchMovies).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
      ),
    );

    await user.clear(input);
    await user.type(input, 'matrix');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() =>
      expect(mockedFetchMovies).toHaveBeenLastCalledWith(
        expect.objectContaining({ query: 'matrix', page: 1 }),
      ),
    );
  });

  test('does not render pagination for a single-page response', async () => {
    const user = userEvent.setup();
    mockedFetchMovies.mockResolvedValue({
      page: 1,
      results: [movie],
      total_pages: 1,
      total_results: 1,
    });
    renderApp();
    await user.type(screen.getByPlaceholderText('Search movies...'), 'dune');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('heading', { name: 'Dune' });
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  test('caps pagination at TMDB page 500', async () => {
    const user = userEvent.setup();
    mockedFetchMovies.mockResolvedValue({
      page: 1,
      results: [movie],
      total_pages: 999,
      total_results: 999,
    });
    renderApp();
    await user.type(screen.getByPlaceholderText('Search movies...'), 'dune');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('heading', { name: 'Dune' });

    expect(
      screen.getByRole('button', { name: 'Page 500' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Page 501' }),
    ).not.toBeInTheDocument();
  });
});
