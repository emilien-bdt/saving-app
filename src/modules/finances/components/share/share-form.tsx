"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/shared/ui/button";
import { ios } from "@/shared/ui/ios";
import { saveShare } from "../../actions/share";

type Props = { partnerName: string; startIso: string; submitLabel: string; /** Page opened once saved. */ nextHref?: string; onSaved?: () => void };

/** Who shares the expenses, and from which day. */
export function ShareForm({ partnerName, startIso, submitLabel, nextHref, onSaved }: Props) {
  const router = useRouter();
  const [name, setName] = useState(partnerName);
  const [startDate, setStartDate] = useState(startIso);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await saveShare({ partnerName: name, startDate });
          if (!result.ok) return setErrors(result.fieldErrors);
          onSaved?.();
          if (nextHref) router.push(nextHref);
        });
      }}
    >
      <label className="grid gap-1.5">
        <span className={ios.label}>Avec qui ?</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Prénom"
          autoComplete="off"
          aria-invalid={errors.partnerName ? true : undefined}
          className={ios.field}
        />
        {errors.partnerName ? <span className="text-sm text-destructive">{errors.partnerName}</span> : null}
      </label>
      <label className="grid gap-1.5">
        <span className={ios.label}>Compter les dépenses à partir du</span>
        <input
          type="date"
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          aria-invalid={errors.startDate ? true : undefined}
          className={ios.field}
        />
        {errors.startDate ? <span className="text-sm text-destructive">{errors.startDate}</span> : null}
      </label>
      <Button type="submit" size="lg" disabled={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
