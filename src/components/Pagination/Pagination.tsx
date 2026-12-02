import ReactPaginateModule from 'react-paginate';

// Vite and other bundlers may expose this CommonJS package as a namespace.
const paginateExport: unknown = ReactPaginateModule;
const ReactPaginate = (
  typeof paginateExport === 'object' &&
  paginateExport !== null &&
  'default' in paginateExport
    ? paginateExport.default
    : paginateExport
) as typeof ReactPaginateModule;

interface PaginationProps {
  pageCount: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  styles: Record<string, string>;
}

export default function Pagination({
  pageCount,
  currentPage,
  onPageChange,
  styles,
}: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <ReactPaginate
      containerClassName={styles.pagination}
      activeClassName={styles.active}
      pageClassName={styles.pagination}
      previousClassName={styles.arrow}
      nextClassName={styles.arrow}
      disabledClassName={styles.disabled}
      breakLabel="..."
      nextLabel="→"
      onPageChange={({ selected }) => onPageChange(selected + 1)}
      pageRangeDisplayed={5}
      pageCount={pageCount}
      previousLabel="←"
      renderOnZeroPageCount={null}
      forcePage={currentPage - 1}
      marginPagesDisplayed={1}
    />
  );
}
