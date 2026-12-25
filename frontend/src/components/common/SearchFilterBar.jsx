import { RotateCcw } from 'lucide-react';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import './common.css';

/**
 * Reusable search and filter toolbar for listing pages.
 */
export function SearchFilterBar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  onReset,
  actions,
}) {
  const hasActiveFilter =
    Boolean(searchValue) || filters.some((f) => Boolean(f.value));

  return (
    <div
      className="card"
      style={{
        padding: 'var(--space-4)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        gap: 'var(--space-3)',
      }}
    >
      {onSearchChange && (
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <Input
            label="Search"
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
          />
        </div>
      )}

      {filters.map((filter) => (
        <div key={filter.key} style={{ flex: '0 1 180px', minWidth: '140px' }}>
          <Select
            label={filter.label}
            value={filter.value}
            onChange={(e) => filter.onChange(e.target.value)}
            options={filter.options}
          />
        </div>
      ))}

      {hasActiveFilter && onReset && (
        <Button
          variant="ghost"
          size="md"
          leftIcon={<RotateCcw size={15} />}
          onClick={onReset}
        >
          Reset
        </Button>
      )}

      {actions && (
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 'var(--space-2)' }}>
          {actions}
        </div>
      )}
    </div>
  );
}
