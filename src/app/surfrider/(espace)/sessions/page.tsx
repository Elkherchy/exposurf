import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Download, Search } from "lucide-react";
import { includeDemoPref, requireStaff } from "@/lib/auth";
import { getSpots, listSessions } from "@/lib/data";
import { ACTIVITIES, SYMPTOMS, labelOf } from "@/lib/domain";
import { duration, num } from "@/lib/format";
import { TIMEZONE } from "@/lib/forecast";
import { DemoToggle } from "../../_components/DashActions";
import {
  Badge,
  Card,
  LevelBadge,
  PageTitle,
  dashPrimary,
  dashSecondary,
} from "../../_components/ui";

export const metadata: Metadata = { title: "Sessions — Espace Surfrider" };

const control =
  "h-10 rounded-lg border border-d-line bg-d-card px-3 text-sm text-d-ink outline-none transition-[border-color,box-shadow] focus:border-d-blue focus:ring-3 focus:ring-d-blue/15";

export default function SessionsPage({
  searchParams,
}: PageProps<"/surfrider/sessions">) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="h-96 animate-pulse rounded-[14px] bg-d-surface"
        />
      }
    >
      <Gate searchParams={searchParams} />
    </Suspense>
  );
}

const str = (v: string | string[] | undefined) =>
  typeof v === "string" ? v : "";

async function Gate({
  searchParams,
}: {
  searchParams: PageProps<"/surfrider/sessions">["searchParams"];
}) {
  const params = await searchParams;
  await requireStaff("/surfrider/sessions");

  const q = str(params.q);
  const spot = str(params.spot);
  const season =
    str(params.saison) === "in"
      ? "in"
      : str(params.saison) === "off"
        ? "off"
        : undefined;
  const symptoms = str(params.symptoms) === "1";
  const includeDemo = await includeDemoPref();

  const [{ rows, total }, spots] = await Promise.all([
    listSessions({
      includeDemo,
      q,
      spot: spot || undefined,
      season,
      symptoms,
      limit: 100,
    }),
    getSpots(),
  ]);

  const exportParams = new URLSearchParams({
    format: "csv",
    demo: includeDemo ? "1" : "0",
  });
  if (q) exportParams.set("q", q);
  if (spot) exportParams.set("spot", spot);
  if (season) exportParams.set("season", season);
  if (symptoms) exportParams.set("symptoms", "1");

  const date = (d: Date) =>
    d.toLocaleDateString("fr-FR", {
      timeZone: TIMEZONE,
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const time = (d: Date) =>
    d.toLocaleTimeString("fr-FR", {
      timeZone: TIMEZONE,
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <>
      <PageTitle
        title="Sessions"
        subtitle="Surfrider Foundation"
        description="Les sessions partagées par les surfeurs, des plus récentes aux plus anciennes. Aucune donnée ne permet d’identifier un surfeur."
        actions={
          <>
            <DemoToggle includeDemo={includeDemo} />
            <a href={`/api/export?${exportParams}`} className={dashPrimary}>
              <Download aria-hidden="true" className="size-4" />
              Exporter ce filtre
            </a>
          </>
        }
      />

      <Card className="p-5 md:p-6">
        <form
          method="get"
          className="mb-5 grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto_auto] md:items-center"
        >
          <label className="flex h-10 items-center gap-2.5 rounded-lg border border-d-line bg-d-card px-3 focus-within:border-d-blue focus-within:ring-3 focus-within:ring-d-blue/15">
            <Search aria-hidden="true" className="size-4 text-d-subtle" />
            <span className="sr-only">Rechercher un spot ou une ville</span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Rechercher un spot ou une ville…"
              className="h-full min-w-0 flex-1 bg-transparent text-sm text-d-ink outline-none placeholder:text-d-subtle"
            />
          </label>
          <label>
            <span className="sr-only">Spot</span>
            <select
              name="spot"
              defaultValue={spot}
              className={`${control} w-full`}
            >
              <option value="">Tous les spots</option>
              {spots.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Saison</span>
            <select
              name="saison"
              defaultValue={season ?? ""}
              className={`${control} w-full`}
            >
              <option value="">Toute l’année</option>
              <option value="off">Hors saison</option>
              <option value="in">Saison de surveillance</option>
            </select>
          </label>
          <label className="flex h-10 items-center gap-2 text-sm text-d-ink">
            <input
              type="checkbox"
              name="symptoms"
              value="1"
              defaultChecked={symptoms}
              className="size-4 accent-[var(--d-blue)]"
            />
            Avec symptômes
          </label>
          <div className="flex gap-2">
            <button type="submit" className={dashPrimary}>
              Filtrer
            </button>
            <Link href="/surfrider/sessions" className={dashSecondary}>
              Effacer
            </Link>
          </div>
        </form>

        <div className="overflow-x-auto rounded-lg border border-d-line">
          <table className="w-full min-w-[60rem] text-left text-sm">
            <thead className="bg-d-surface text-[13px] text-d-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Date
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Spot
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Activité
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Durée
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Risque
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Exposition
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Symptômes
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Source
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-d-line tabular">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-d-muted"
                  >
                    Aucune session ne correspond à ces filtres.
                  </td>
                </tr>
              ) : (
                rows.map((s) => {
                  const types = [
                    ...new Set(s.symptoms.flatMap((e) => e.types)),
                  ];
                  return (
                    <tr
                      key={s._id}
                      className="bg-d-card transition-colors hover:bg-d-surface/60"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        {date(s.startedAt)}
                        <span className="block text-xs text-d-muted">
                          {time(s.startedAt)}
                        </span>
                      </td>
                      <th
                        scope="row"
                        className="px-4 py-3 font-medium text-d-ink"
                      >
                        {s.spot?.name ?? s.spotId}
                        <span className="block text-xs font-normal text-d-muted">
                          {s.spot?.city}
                        </span>
                      </th>
                      <td className="px-4 py-3">
                        {labelOf(ACTIVITIES, s.activity)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {duration(s.durationMin)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <LevelBadge level={s.risk.level} />
                        <span className="ml-2 text-xs text-d-muted">
                          {s.risk.score}/100
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {num(s.exposure)} h-éq.
                      </td>
                      <td className="px-4 py-3 text-d-muted">
                        {s.symptoms.length === 0
                          ? "Pas de suivi"
                          : types.length === 0
                            ? "Rien à signaler"
                            : types
                                .map((id) => labelOf(SYMPTOMS, id))
                                .join(", ")}
                      </td>
                      <td className="px-4 py-3">
                        {s.demo ? (
                          <Badge tone="neutral">Démo</Badge>
                        ) : (
                          <Badge>Réelle</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-d-muted">
          {rows.length} session{rows.length > 1 ? "s" : ""} affichée
          {rows.length > 1 ? "s" : ""}
          {total > rows.length
            ? ` sur ${num(total, 0)}. Exportez pour obtenir la liste complète.`
            : "."}
        </p>
      </Card>
    </>
  );
}
