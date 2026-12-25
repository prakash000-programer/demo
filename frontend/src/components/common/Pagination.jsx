import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import './common.css';

export function Pagination({
  page = 1,
  totalPages = 1,
  totalItems = 0,
  onPageChange,
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 'var(--space-3)',
        marginTop: 'var(--space-4)',
      }}
    >
      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
        Page <strong>{page}</strong> of <strong>{totalPages}</strong>
        {totalItems > 0 ? ` (${totalItems} total)` : ''}
      </span>
      <div style={{ display: 'inline-flex', gap: 'var(--space-2)' }}>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ChevronLeft size={14} />}
          disabled={page <= 1}
          onClick={() => onPageChange?.(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          rightIcon={<ChevronRight size={14} />}
          disabled={page >= totalPages}
          onClick={() => onPageChange?.(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
