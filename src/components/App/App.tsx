import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { fetchMovies } from '../../services/movieService';
import type { Movie } from '../../types/movie';
import ErrorMessage from '../ErrorMessage/ErrorMessage';
import Loader from '../Loader/Loader';
import MovieGrid from '../MovieGrid/MovieGrid';
import MovieModal from '../MovieModal/MovieModal';
import Pagination from '../Pagination/Pagination';
import SearchBar from '../SearchBar/SearchBar';
import styles from './App.module.css';

export default function App() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['movies', search, page],
    queryFn: ({ signal }) => fetchMovies({ query: search, page, signal }),
    enabled: Boolean(search),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === search ? previousData : undefined,
  });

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
  const movies = data?.results ?? [];
  const pageCount = Math.min(data?.total_pages ?? 0, 500);

  useEffect(() => {
    if (data && movies.length === 0) {
      toast('No movies found for your request.');
    }
  }, [data, movies.length]);

  return (
    <div className={styles.app}>
      <SearchBar onSubmit={handleSearch} />
      {isLoading ? (
        <Loader />
      ) : isError ? (
        <ErrorMessage />
      ) : movies.length > 0 ? (
        <>
          <MovieGrid movies={movies} onSelect={setSelectedMovie} />
          <Pagination
            pageCount={pageCount}
            currentPage={page}
            onPageChange={handlePageChange}
            styles={styles}
          />
        </>
      ) : null}
      {selectedMovie && (
        <MovieModal movie={selectedMovie} onClose={handleClose} />
      )}
    </div>
  );
}
