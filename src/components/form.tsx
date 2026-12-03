"use client";

import { useId } from "react";
import { Checkbox, CheckboxGroup, Label, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { CheckCircle2 } from "lucide-react";

/**
 * Primitives de formulaire :
 * étapes numérotées, champs à contour, contrôle segmenté, messages d'erreur reliés au champ.
 */

export function FormStep({
  n,
  title,
  description,
  done = false,
  children,
}: {
  n: number;
  title: string;
  description?: string;
  done?: boolean;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <fieldset aria-labelledby={id} className="flex min-w-0 flex-col gap-6 border-t border-line pt-7 first:border-t-0 first:pt-0">
      <div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-primary-ink tabular">{String(n).padStart(2, "0")}</span>
          <legend id={id} className="font-display text-lg font-medium tracking-display text-ink">
            {title}
          </legend>
          <span aria-hidden="true" className="h-px flex-1 bg-line" />
          {done && (
            <span className="flex items-center gap-1 text-xs text-flag-vert">
              <CheckCircle2 aria-hidden="true" className="size-4" />
              <span className="sr-only">Étape complète</span>
            </span>
          )}
        </div>
        {description && <p className="mt-1.5 text-sm text-ink-muted">{description}</p>}
      </div>
      {children}
    </fieldset>
  );
}

export function Field({
  label,
  htmlFor,
  required,
  help,
  error,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  help?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-danger">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : (
        help && (
          <p id={`${htmlFor}-help`} className="text-sm text-ink-muted">
            {help}
          </p>
        )
      )}
    </div>
  );
}

/** Contrôle segmenté (ToggleButtonGroup HeroUI) : 2 à 5 options courtes, une seule réponse. */
export function Segmented({
  label,
  options,
  value,
  onChange,
  error,
  required,
}: {
  label: string;
  options: readonly { id: string; label: string }[];
  value: string | null;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:items-center md:gap-4">
      <span id={id} className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-danger">
            *
          </span>
        )}
      </span>
      <div className="flex flex-col gap-1.5">
        <ToggleButtonGroup
          aria-labelledby={id}
          selectionMode="single"
          disallowEmptySelection
          fullWidth
          selectedKeys={value ? [value] : []}
          onSelectionChange={(keys) => {
            const next = [...keys][0];
            if (next !== undefined) onChange(String(next));
          }}
          className={`rounded-lg border bg-sunken p-0.5 ${error ? "border-danger" : "border-line"}`}
        >
          {options.map((o, i) => (
            <ToggleButton
              key={o.id}
              id={o.id}
              className="h-10 flex-1 rounded-md bg-transparent px-2 text-sm font-medium text-ink-muted shadow-none transition-colors hover:text-ink data-[selected=true]:bg-card data-[selected=true]:text-ink data-[selected=true]:shadow-[var(--shadow-sm)]"
            >
              {i > 0 && <ToggleButtonGroup.Separator className="opacity-0" />}
              {o.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Champ à libellé intégré dans le cadre (libellé en petit au-dessus de la valeur),
 * comme les champs Latitude / Longitude d'Open-Meteo. L'enfant porte la classe « float-input ».
 */
export function FloatField({
  label,
  htmlFor,
  required,
  error,
  invalid,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  invalid?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <div
        data-invalid={error || invalid ? "true" : undefined}
        className="rounded-lg border border-line-strong bg-card px-3 pt-1.5 pb-1 transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/20 hover:border-ink/40 data-[invalid=true]:border-danger"
      >
        <label htmlFor={htmlFor} className="block text-[11px] leading-4 text-ink-muted">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-danger">
              *
            </span>
          )}
        </label>
        {children}
      </div>
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Cases à cocher en grille (CheckboxGroup HeroUI), comme les listes de variables d'Open-Meteo. */
export function CheckGrid({
  label,
  options,
  value,
  onChange,
  columns = 3,
  description,
}: {
  label: string;
  options: readonly { id: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
  columns?: 2 | 3 | 4;
  description?: string;
}) {
  // Deux colonnes dès le téléphone : la fiche reste courte à faire défiler.
  const cols = { 2: "grid-cols-2", 3: "grid-cols-2 lg:grid-cols-3", 4: "grid-cols-2 lg:grid-cols-4" }[columns];
  return (
    <CheckboxGroup value={value} onChange={onChange} className="flex flex-col gap-2.5">
      <Label className="text-sm font-medium text-ink">
        {label}
        {value.length > 0 && <span className="ml-2 font-mono text-xs font-normal text-ink-muted tabular">{value.length} coché(s)</span>}
      </Label>
      <div className={`grid gap-x-3 gap-y-0.5 sm:gap-x-6 ${cols}`}>
        {options.map((o) => (
          <Checkbox key={o.id} value={o.id} className="min-h-9 rounded-md px-1.5 transition-colors hover:bg-sunken/70">
            <Checkbox.Content className="flex min-h-11 items-center gap-2.5 text-[15px] leading-snug text-ink">
              <Checkbox.Control className="size-[18px] rounded-[5px] border border-line-strong">
                <Checkbox.Indicator />
              </Checkbox.Control>
              {o.label}
            </Checkbox.Content>
          </Checkbox>
        ))}
      </div>
      {description && <p className="text-xs text-ink-muted">{description}</p>}
    </CheckboxGroup>
  );
}
