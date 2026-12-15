import Button from './Button';

export default function Pagination({ page, totalPages, total, onChange, label }) {
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-end gap-3 pt-3 text-xs">
      <span aria-live="polite">{total} results - Page {page} of {totalPages}</span>
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}
