"use client";

import { Description, Label, Tag, TagGroup } from "@heroui/react";
import { Check } from "lucide-react";
import type { Selection } from "react-aria-components";

interface Option {
  id: string;
  label: string;
}

type Props = {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  options: readonly Option[];
  className?: string;
} & (
  | { multiple: true; value: string[]; onChange: (value: string[]) => void }
  | { multiple?: false; value: string | null; onChange: (value: string) => void }
);

/**
 * Puces de choix (TagGroup HeroUI) : contour fin, coche quand c'est choisi.
 * Cibles de 44 px : la fiche se remplit souvent les doigts mouillés.
 */
export function Choices(props: Props) {
  const { label, description, error, required, options, className = "" } = props;
  const selected = new Set<string>(props.multiple ? props.value : props.value ? [props.value] : []);

  const handle = (keys: Selection) => {
    const values = keys === "all" ? options.map((o) => o.id) : [...keys].map(String);
    if (props.multiple) props.onChange(values);
    else if (values[0]) props.onChange(values[0]); // un choix unique ne se désélectionne pas
  };

  return (
    <TagGroup
      selectionMode={props.multiple ? "multiple" : "single"}
      selectedKeys={selected}
      onSelectionChange={handle}
      size="lg"
      className={`flex flex-col gap-2.5 ${className}`}
    >
      <Label className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-danger">
            *
          </span>
        )}
        {props.multiple && props.value.length > 0 && (
          <span className="ml-2 font-mono text-xs font-normal text-ink-muted tabular">{props.value.length} choisi(s)</span>
        )}
      </Label>
      <TagGroup.List className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Tag
            key={o.id}
            id={o.id}
            textValue={o.label}
            className="group/tag min-h-11 gap-1.5 rounded-full border border-line-strong bg-transparent px-4 text-[15px] font-normal text-ink transition-colors hover:border-ink/45 data-[selected=true]:border-primary data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary-ink"
          >
            <Check
              aria-hidden="true"
              className="-ml-1 hidden size-4! text-primary-ink group-data-[selected=true]/tag:block"
              strokeWidth={2.4}
            />
            {o.label}
          </Tag>
        ))}
      </TagGroup.List>
      {description && !error && <Description className="text-sm text-ink-muted">{description}</Description>}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </TagGroup>
  );
}
