import { EmptyState } from './EmptyState';
import { LoadingIndicator } from './LoadingIndicator';
import './common.css';

/**
 * Reusable responsive data table.
 * Renders headers, rows, optional actions column, loading state, and empty state.
 */
export function DataTable({
  columns = [],
  rows = [],
  rowKey = 'id',
  isLoading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items to display right now.',
  renderActions,
  caption,
}) {
  const getKey = (row, index) =>
    typeof rowKey === 'function' ? rowKey(row, index) : row[rowKey] ?? index;

  if (isLoading) {
    return (
      <div className="data-table-container data-table-state">
        <LoadingIndicator label="Loading records..." />
      </div>
    );
  }

  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="data-table-container">
      <div className="responsive-table-wrapper">
        <table className="data-table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} scope="col">
                  {col.label}
                </th>
              ))}
              {renderActions && (
                <th scope="col" style={{ textAlign: 'right' }}>
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={getKey(row, index)}>
                {columns.map((col) => (
                  <td key={col.key}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
                {renderActions && (
                  <td style={{ textAlign: 'right' }}>
                    <div className="data-table-actions">{renderActions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
