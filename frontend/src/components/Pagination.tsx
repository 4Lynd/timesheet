interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  size: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  size,
  onPageChange,
  disabled = false,
}: PaginationProps) {
  const pageCount = Math.max(1, totalPages);
  const currentPage = Math.min(Math.max(0, page), pageCount - 1);
  const firstItem = totalItems === 0 ? 0 : currentPage * size + 1;
  const lastItem = Math.min((currentPage + 1) * size, totalItems);

  return (
    <nav
      className="mt-4 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between"
      aria-label="Navigasi halaman"
    >
      <p className="text-gray-600" aria-live="polite">
        Menampilkan {firstItem}–{lastItem} dari {totalItems} data
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={disabled || currentPage === 0}
          className="rounded border border-gray-300 px-3 py-1.5 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Sebelumnya
        </button>
        <span className="text-gray-600">
          Halaman {currentPage + 1} dari {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={disabled || currentPage >= pageCount - 1}
          className="rounded border border-gray-300 px-3 py-1.5 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Selanjutnya
        </button>
      </div>
    </nav>
  );
}
