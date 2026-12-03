import type { SessionDoc, SpotDoc } from "./domain";
import { isWinterStudy } from "./ocean";

/** PDF texte/vectoriel sans service externe ni dépendance native, utilisable dans une route Next. */
export function advocacyPdf(sessions: SessionDoc[], spots: SpotDoc[], generatedAt: Date, scope: string): Uint8Array {
  const clean = (text: string) => text.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/œ/g, "oe").replace(/Œ/g, "OE").replace(/…/g, "...").replace(/[^\x20-\xff]/g, "");
  const hex = (text: string) => Buffer.from(clean(text), "latin1").toString("hex");
  const pages: string[] = [];
  let commands: string[] = [];
  let y = 720;
  const text = (x: number, top: number, value: string, size = 11, bold = false, color = "0.09 0.16 0.27") => {
    commands.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${color} rg 1 0 0 1 ${x} ${top} Tm <${hex(value)}> Tj ET`);
  };
  const rect = (x: number, top: number, w: number, h: number, color: string) => commands.push(`${color} rg ${x} ${top} ${w} ${h} re f`);
  const page = () => {
    if (commands.length) pages.push(commands.join("\n"));
    commands = [];
    rect(0, 756, 595, 86, "0.024 0.106 0.145");
    text(44, 806, "ÉCUME / SURFRIDER", 11, true, "0.61 0.87 0.84");
    text(44, 777, "Pour une eau suivie toute l'année", 22, true, "1 1 1");
    y = 723;
  };
  const ensure = (height: number) => { if (y - height < 65) page(); };
  const line = (value: string, size = 11, bold = false) => { ensure(20); text(44, y, value, size, bold); y -= 20; };
  const paragraph = (value: string) => {
    const words = clean(value).split(/\s+/);
    let current = "";
    for (const word of words) {
      if ((current + " " + word).length > 85) { line(current, 10); current = word; } else current += (current ? " " : "") + word;
    }
    if (current) line(current, 10);
    y -= 9;
  };
  page();
  line("NOTE DE PLAIDOYER EUROPEEN", 12, true);
  paragraph(`Générée le ${generatedAt.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}. ${scope}`);
  const demo = sessions.filter((s) => s.demo).length;
  if (demo) { rect(44, y - 14, 507, 28, "1 0.9 0.75"); text(54, y - 4, `DEMONSTRATION : ${demo} sessions synthétiques. Ne pas utiliser comme preuve.`, 10, true); y -= 42; }
  const winter = sessions.filter((s) => isWinterStudy(s.startedAt));
  const followed = sessions.filter((s) => s.symptoms.length > 0);
  const sick = followed.filter((s) => s.symptoms.some((e) => e.types.length > 0));
  const metrics = [["SESSIONS", String(sessions.length)], ["HEURES D'IMMERSION", String(Math.round(sessions.reduce((sum, s) => sum + s.durationMin, 0) / 60))], ["OCTOBRE - AVRIL", String(winter.length)], ["AVEC SYMPTOMES", `${sick.length} / ${followed.length}`]];
  for (const [index, metric] of metrics.entries()) {
    const x = 44 + index * 129;
    rect(x, y - 60, 120, 73, "0.91 0.97 0.97");
    text(x + 9, y - 5, metric[0], 8, true);
    text(x + 9, y - 37, metric[1], 23, true, "0.04 0.44 0.48");
  }
  y -= 92;
  line("Ce que les contributions documentent", 14, true);
  paragraph(`${winter.length} sessions ont eu lieu entre octobre et avril, dont ${winter.filter((s) => s.symptoms.some((e) => e.types.length > 0)).length} suivies de symptômes déclarés. ${sessions.filter((s) => s.pollutions.length > 0).length} fiches mentionnent une pollution ou un phénomène inhabituel. Le suivi santé porte sur ${followed.length} sessions ; une absence de réponse n'est pas une absence de symptôme.`);
  paragraph("Ces observations soutiennent l'étude des usages de l'eau toute l'année et la demande de surveillance adaptée aux périodes de pratique. La période octobre-avril est un choix d'analyse ; ce rapport ne détermine pas les obligations de surveillance propres à chaque site.");
  line("Sessions et santé par spot", 14, true);
  const tableHead = () => { ensure(48); rect(44, y - 9, 507, 24, "0.91 0.97 0.97"); text(52, y, "SPOT", 9, true); text(306, y, "SESSIONS", 9, true); text(387, y, "SUIVIES", 9, true); text(463, y, "SYMPTOMES", 9, true); y -= 29; };
  tableHead();
  const rows = spots.map((spot) => { const own = sessions.filter((s) => s.spotId === spot._id); return { name: spot.name, count: own.length, followed: own.filter((s) => s.symptoms.length > 0).length, sick: own.filter((s) => s.symptoms.some((e) => e.types.length > 0)).length }; }).filter((r) => r.count > 0).sort((a, b) => b.count - a.count);
  for (const row of rows) {
    if (y < 96) { page(); line("Sessions et santé par spot (suite)", 14, true); tableHead(); }
    text(52, y, row.name.length > 40 ? row.name.slice(0, 37) + "..." : row.name, 10);
    text(322, y, String(row.count), 10); text(403, y, String(row.followed), 10); text(485, y, String(row.sick), 10); y -= 23;
  }
  if (!rows.length) paragraph("Aucune session ne correspond aux filtres choisis. Aucun résultat ne peut être interprété.");
  y -= 12; ensure(150);
  line("Méthode et limites", 14, true);
  paragraph("Source : contributions Écume, prévisions Open-Meteo et référentiel des spots. Symptômes autodéclarés à 24 h / 48 h ; les anciennes réponses à J+3 sont également comptées dans cette synthèse. Une session avec plusieurs symptômes n'est comptée qu'une fois. Les effectifs, biais de participation et facteurs non mesurés limitent toute interprétation : aucune causalité ni diagnostic n'est établi.");
  paragraph("Ce document ne contient ni pseudo, ni identifiant de surfeur, ni commentaire libre. Les exports CSV et JSON associés permettent une analyse détaillée. Document généré par le prototype Écume ; il ne constitue pas une publication officielle de Surfrider.");
  pages.push(commands.join("\n"));
  const objects: string[] = ["<< /Type /Catalog /Pages 2 0 R >>", "", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  const kids: string[] = [];
  pages.forEach((stream, index) => {
    const pageId = objects.length + 1;
    const contentId = pageId + 1;
    kids.push(`${pageId} 0 R`);
    const footer = `BT /F1 9 Tf 0.4 0.45 0.5 rg 1 0 0 1 44 34 Tm <${hex(`Écume - Données participatives | ${index + 1} / ${pages.length}`)}> Tj ET`;
    const content = stream + "\n" + footer;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
    objects.push(`<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`);
  });
  objects[1] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages.length} >>`;
  let document = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, i) => { offsets.push(Buffer.byteLength(document, "latin1")); document += `${i + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = Buffer.byteLength(document, "latin1");
  document += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` + offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  document += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Uint8Array(Buffer.from(document, "latin1"));
}
