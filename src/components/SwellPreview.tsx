/** Courbe légère issue des mêmes prévisions que la page du spot. Les trous restent visibles. */
export function SwellPreview({ values, className = "" }: { values: (number | null)[]; className?: string }) {
  const available = values.filter((value): value is number => value !== null);
  if (available.length < 2) return <span className="ocean-no-forecast">Prévisions indisponibles</span>;
  const max = Math.max(...available, 0.5);
  const path = values.map((value, index) => value === null ? "" : `${index === 0 || values[index - 1] === null ? "M" : "L"}${index * 320 / (values.length - 1)},${65 - value / max * 48}`).join(" ");
  return <svg className={className} viewBox="0 0 320 78" fill="none" aria-hidden="true"><path d="M0 65H320M0 35H320" stroke="currentColor" opacity=".12" strokeDasharray="3 5" /><path d={path} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
