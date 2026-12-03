import { ContentCard, ResponsiveTable } from "./InteriorContent";

/** Les textes et les tableaux partagent les cartes des autres pages internes. */
export function LegalSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <ContentCard id={id} title={title}><div className="interior-legal-copy">{children}</div></ContentCard>
  );
}

export function LegalTable({ head, rows, caption = "Informations détaillées" }: { head: string[]; rows: React.ReactNode[][]; caption?: string }) {
  return <ResponsiveTable head={head} rows={rows} caption={caption} />;
}
