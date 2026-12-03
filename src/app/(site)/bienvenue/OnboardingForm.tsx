"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Description, Label, Switch, toast } from "@heroui/react";
import { ArrowRight } from "lucide-react";
import { Choices } from "@/components/Choices";
import { FloatField, FormStep } from "@/components/form";
import { ACTIVITIES } from "@/lib/domain";

function ConsentSwitch({
  isSelected,
  onChange,
  title,
  detail,
  required,
}: {
  isSelected: boolean;
  onChange: (value: boolean) => void;
  title: string;
  detail: string;
  required?: boolean;
}) {
  return (
    <Switch
      isSelected={isSelected}
      onChange={onChange}
      className="flex flex-col gap-1 rounded-xl border border-line p-4 transition-colors hover:border-line-strong data-[selected=true]:border-primary/50 data-[selected=true]:bg-primary/[0.04]"
    >
      <Switch.Content className="flex min-w-0 cursor-pointer flex-row items-start gap-3">
        <Switch.Control className="mt-0.5 shrink-0">
          <Switch.Thumb />
        </Switch.Control>
        <Label className="cursor-pointer text-sm font-medium text-ink">
          {title}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-danger">
              *
            </span>
          )}
        </Label>
      </Switch.Content>
      <Description className="pl-[3.25rem] text-sm leading-relaxed text-ink-muted">{detail}</Description>
    </Switch>
  );
}

export function OnboardingForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [pseudo, setPseudo] = useState("");
  const [activity, setActivity] = useState<string>("surf");
  const [consentResearch, setConsentResearch] = useState(false);
  const [consentHealth, setConsentHealth] = useState(false);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const local: Record<string, string> = {};
    if (pseudo.trim().length < 2) local.pseudo = "Choisissez un pseudo d’au moins 2 caractères.";
    if (!consentResearch) local.consentResearch = "Ce partage est le cœur d’ExpoSurf : activez-le pour continuer.";
    setErrors(local);
    if (Object.keys(local).length) return;

    setPending(true);
    try {
      const response = await fetch("/api/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pseudo, activity, consentResearch, consentHealth }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrors(Object.fromEntries((data.details ?? []).map((d: { path: string; message: string }) => [d.path, d.message])));
        toast.danger(data.error ?? "Profil non créé");
        return;
      }
      toast.success(`Bienvenue ${data.pseudo}`);
      router.push(next?.startsWith("/") ? next : "/");
      router.refresh();
    } catch {
      toast.danger("Pas de réseau : le profil n’a pas pu être créé. Réessayez dans un instant.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="panel flex flex-col gap-10 p-5 md:p-8">
      <FormStep n={1} title="Votre pseudo" done={pseudo.trim().length >= 2}>
        <div className="grid gap-3 md:grid-cols-2">
          <FloatField label="Pseudo, visible par vous seul" htmlFor="pseudo" required error={errors.pseudo}>
            <input
              id="pseudo"
              value={pseudo}
              onChange={(e) => setPseudo(e.target.value)}
              maxLength={30}
              autoComplete="nickname"
              placeholder="vague_du_matin"
              aria-invalid={Boolean(errors.pseudo)}
              aria-describedby={errors.pseudo ? "pseudo-error" : undefined}
              className="float-input"
            />
          </FloatField>
        </div>
      </FormStep>

      <FormStep n={2} title="Votre pratique" done>
        <Choices label="Pratique principale" options={ACTIVITIES} value={activity} onChange={setActivity} />
      </FormStep>

      <FormStep n={3} title="Vos données" done={consentResearch}>
        <div className="grid gap-3 md:grid-cols-2">
          <ConsentSwitch
            required
            isSelected={consentResearch}
            onChange={setConsentResearch}
            title="Partager mes sessions avec Surfrider"
            detail="Lieu, durée, fréquentation, observations. Sans pseudo, pour l’étude de la qualité de l’eau."
          />
          <ConsentSwitch
            isSelected={consentHealth}
            onChange={setConsentHealth}
            title="Suivi santé après la session"
            detail="Facultatif. Une question à J+1 et J+3 : otite, gastro, irritation. Donnée de santé, modifiable à tout moment."
          />
        </div>
        {errors.consentResearch && (
          <p role="alert" className="-mt-3 text-sm text-danger">
            {errors.consentResearch}
          </p>
        )}
      </FormStep>

      <div className="flex flex-col-reverse items-stretch gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-muted">
          <span aria-hidden="true" className="text-danger">
            *
          </span>{" "}
          obligatoire
        </p>
        <Button type="submit" isPending={pending} className="group h-12 rounded-lg bg-ink px-5 font-medium text-canvas hover:opacity-90">
          Créer mon profil
          <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Button>
      </div>
    </form>
  );
}
