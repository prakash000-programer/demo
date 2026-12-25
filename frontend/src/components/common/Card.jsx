import './common.css';

export function Card({ title, subtitle, headerAction, footer, children, className = '' }) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || subtitle || headerAction) && (
        <header className="card-header">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </header>
      )}
      <div className="card-body">{children}</div>
      {footer && <footer className="card-footer">{footer}</footer>}
    </section>
  );
}
