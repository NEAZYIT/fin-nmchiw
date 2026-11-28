"use client";

import { Brain, Compass, Lock, MapPin, NotebookPen, Users, Wallet } from "lucide-react";
import { dictionaries, type Locale } from "@/shared/i18n";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";

export function MemoryInspector({ locale }: { locale: Locale }) {
  const dict = dictionaries[locale].debugMode.memory;
  const draft = useOutingStore((s) => s.draft);
  const plan = useOutingStore((s) => s.plan);
  const conversationNotes = useOutingStore((s) => s.conversationNotes);

  const cityName = plan?.preferences.city.name ?? draft.city?.name ?? dict.notSet;
  const people = plan?.preferences.people ?? draft.people;
  const group = plan?.preferences.group ?? draft.group;
  const budgetCentimes =
    plan?.preferences.budgetPerPersonCentimes ?? draft.budgetPerPersonCentimes;
  const budgetLabel =
    budgetCentimes !== null ? `${centimesToMad(budgetCentimes)} DH` : dict.notSet;
  const scheduleLabel =
    plan?.preferences.startTime ?? (draft.startTime || dict.notSet);

  return (
    <div className="space-y-3.5">
      {/* Preferences */}
      <section className="rounded-2xl border border-border bg-background p-3.5">
        <div className="mb-2.5 flex items-center gap-2">
          <Compass className="size-4 text-accent" />
          <h3 className="text-xs font-semibold text-foreground">
            {dict.preferencesTitle}
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-surface px-2.5 py-2">
            <span className="flex items-center gap-1 text-[10px] text-muted">
              <MapPin className="size-3" />
              {dict.cityLabel}
            </span>
            <p className="mt-0.5 truncate font-semibold text-foreground">{cityName}</p>
          </div>
          <div className="rounded-xl bg-surface px-2.5 py-2">
            <span className="flex items-center gap-1 text-[10px] text-muted">
              <Users className="size-3" />
              {dict.groupLabel}
            </span>
            <p className="mt-0.5 truncate font-semibold text-foreground">
              {group} ({people})
            </p>
          </div>
          <div className="rounded-xl bg-surface px-2.5 py-2">
            <span className="flex items-center gap-1 text-[10px] text-muted">
              <Wallet className="size-3" />
              {dict.budgetLabel}
            </span>
            <p className="mt-0.5 truncate font-semibold text-foreground">{budgetLabel}</p>
          </div>
          <div className="rounded-xl bg-surface px-2.5 py-2">
            <span className="text-[10px] text-muted">{dict.scheduleLabel}</span>
            <p className="mt-0.5 truncate font-semibold text-foreground">{scheduleLabel}</p>
          </div>
        </div>
      </section>

      {/* AI Conversation Notes */}
      <section className="rounded-2xl border border-border bg-background p-3.5">
        <div className="mb-2 flex items-center gap-2">
          <NotebookPen className="size-4 text-violet-500" />
          <h3 className="text-xs font-semibold text-foreground">{dict.notesTitle}</h3>
        </div>
        {conversationNotes.length === 0 ? (
          <p className="text-xs leading-relaxed text-muted">{dict.notesEmpty}</p>
        ) : (
          <ul className="space-y-1.5">
            {conversationNotes.map((note, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-xl bg-surface px-2.5 py-1.5 text-xs text-foreground"
              >
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-violet-500" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Current Plan State */}
      <section className="rounded-2xl border border-border bg-background p-3.5">
        <div className="mb-2 flex items-center gap-2">
          <Brain className="size-4 text-emerald-500" />
          <h3 className="text-xs font-semibold text-foreground">{dict.planTitle}</h3>
        </div>
        {!plan ? (
          <p className="text-xs leading-relaxed text-muted">{dict.planEmpty}</p>
        ) : (
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-xl bg-surface px-2.5 py-1.5 font-semibold text-foreground">
              {dict.stopsCount(plan.stops.length)}
            </span>
            {plan.route.distanceMeters !== null && (
              <span className="rounded-xl bg-surface px-2.5 py-1.5 font-medium text-foreground">
                {dict.routeLabel}: {(plan.route.distanceMeters / 1000).toFixed(1)} km (
                {plan.route.mode === "driving-car" ? "🚗" : "🚶"})
              </span>
            )}
            {plan.budget.maxPerPersonCentimes !== null && (
              <span className="rounded-xl bg-surface px-2.5 py-1.5 font-medium text-foreground">
                ~{centimesToMad(plan.budget.maxPerPersonCentimes)} DH/pers.
              </span>
            )}
          </div>
        )}
      </section>

      {/* Security & Privacy */}
      <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3.5">
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <h3 className="text-xs font-semibold text-foreground">
              {dict.securityTitle}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {dict.securityDesc}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
