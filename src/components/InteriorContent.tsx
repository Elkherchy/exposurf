import { ChevronDown, List } from "lucide-react";
import "@/app/interior-content.css";

export function ContentCard({ id, title, description, actions, children, className = "" }: {
  id: string; title: string; description?: React.ReactNode; actions?: React.ReactNode;
  children: React.ReactNode; className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`interior-card ${className}`}>
      <header className="interior-card-heading">
        <div className="interior-card-heading-copy">
          <h2 id={`${id}-title`}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="interior-card-actions">{actions}</div>}
      </header>
      <div className="interior-card-body">{children}</div>
    </section>
  );
}

export function ContentsNav({ items }: { items: { id: string; title: string }[] }) {
  const links = <ol>{items.map((item) => <li key={item.id}><a href={`#${item.id}`}>{item.title}</a></li>)}</ol>;
  return (
    <>
      <nav aria-label="Sommaire" className="interior-nav interior-toc-desktop">
        <p className="interior-nav-title"><List aria-hidden="true" />Sur cette page</p>
        {links}
      </nav>
      <details className="interior-nav interior-toc-mobile">
        <summary><List aria-hidden="true" />Sur cette page<ChevronDown aria-hidden="true" /></summary>
        <nav aria-label="Sommaire">{links}</nav>
      </details>
    </>
  );
}

/** Une seule table sémantique, présentée en fiches sur les petits écrans. */
export function ResponsiveTable({ head, rows, caption }: { head: string[]; rows: React.ReactNode[][]; caption: string }) {
  return (
    <div className="interior-table">
      <table role="table">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup"><tr role="row">{head.map((label) => <th key={label} scope="col" role="columnheader">{label}</th>)}</tr></thead>
        <tbody role="rowgroup">
          {rows.map((row, index) => (
            <tr key={index} role="row">
              {row.map((value, column) => column === 0 ? (
                <th key={column} scope="row" role="rowheader"><span className="interior-table-label" aria-hidden="true">{head[column]}</span><div>{value}</div></th>
              ) : (
                <td key={column} role="cell"><span className="interior-table-label" aria-hidden="true">{head[column]}</span><div>{value}</div></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
