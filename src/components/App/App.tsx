import { keepPreviousData, useQuery } from '@tanstack/react-query';
import ReactPaginateModule from 'react-paginate';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { fetchMovies } from '../../services/movieService';
import type { Movie } from '../../types/movie';
import ErrorMessage from '../ErrorMessage/ErrorMessage';
import Loader from '../Loader/Loader';
import MovieGrid from '../MovieGrid/MovieGrid';
import MovieModal from '../MovieModal/MovieModal';
import SearchBar from '../SearchBar/SearchBar';
import styles from './App.module.css';

// Vite may expose this CommonJS package as a namespace with a default export.
const paginateExport: unknown = ReactPaginateModule;
const ReactPaginate = (
  typeof paginateExport === 'object' &&
  paginateExport !== null &&
  'default' in paginateExport
    ? paginateExport.default
    : paginateExport
) as typeof ReactPaginateModule;

export default function App() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  const { data, isLoading, isSuccess, isError, isPlaceholderData } = useQuery({
    queryKey: ['movies', search, page],
    queryFn: async ({ signal }) => ({
      ...(await fetchMovies({ query: search, page, signal })),
      searchTerm: search,
    }),
    placeholderData: keepPreviousData,
    enabled: Boolean(search),
  });

  const hasCurrentData = data?.searchTerm === search;
  const movies = hasCurrentData ? data.results : [];
  const pageCount = Math.min(data?.total_pages ?? 0, 500);

  useEffect(() => {
    if (
      isSuccess &&
      !isPlaceholderData &&
      hasCurrentData &&
      data.results.length === 0
    ) {
      toast('No movies found for your request.');
    }
  }, [data, hasCurrentData, isPlaceholderData, isSuccess]);

  const handleSearch = useCallback((query: string): void => {
    setPage(1);
    setSearch(query);
    setSelectedMovie(null);
  }, []);

  const handlePageChange = useCallback((nextPage: number): void => {
    setPage(nextPage);
    setSelectedMovie(null);
  }, []);

  const handleClose = useCallback(() => setSelectedMovie(null), []);

  const isWaitingForCurrentSearch =
    isLoading || (isPlaceholderData && !hasCurrentData);

  return (
    <div className={styles.app}>
      <SearchBar onSubmit={handleSearch} />
      {search && (
        <>
          {isWaitingForCurrentSearch ? (
            <Loader />
          ) : isError ? (
            <ErrorMessage />
          ) : isSuccess && hasCurrentData && movies.length > 0 ? (
            <>
              <MovieGrid movies={movies} onSelect={setSelectedMovie} />
              {pageCount > 1 && (
                <ReactPaginate
                  pageCount={pageCount}
                  pageRangeDisplayed={5}
                  marginPagesDisplayed={1}
                  onPageChange={({ selected }) =>
                    handlePageChange(selected + 1)
                  }
                  forcePage={page - 1}
                  containerClassName={styles.pagination}
                  activeClassName={styles.active}
                  previousClassName={styles.arrow}
                  nextClassName={styles.arrow}
                  disabledClassName={styles.disabled}
                  previousLabel="←"
                  nextLabel="→"
                  breakLabel="..."
                  renderOnZeroPageCount={null}
                />
              )}
            </>
          ) : null}
        </>
      )}
      {selectedMovie && (
        <MovieModal movie={selectedMovie} onClose={handleClose} />
      )}
    </div>
  );
}
