"use client";

import { Calendar, Coins, Compass, Plus, Send, Sparkles } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { Plan } from "@/entities/outing";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { centimesToMad } from "@/shared/lib/money";
import { useOutingStore } from "@/shared/store";
import { BeamSurface } from "@/shared/ui";

interface ChatPanelProps {
  plan: Plan;
  onSendPrompt?: (text: string) => void;
}

export function ChatPanel({ plan, onSendPrompt }: ChatPanelProps) {
  const locale = useOutingStore((s) => s.locale);
  const messages = useOutingStore((s) => s.messages);
  const [input, setInput] = useState("");
  const dict = dictionaries[locale];

  const durationHours = Math.round(plan.preferences.durationMinutes / 60);
  const maxPerPerson = centimesToMad(plan.budget.maxPerPersonCentimes ?? 0);

  const suggestions = [
    { id: "cheaper", label: dict.workspacePage.suggestions.cheaper, icon: Coins },
    { id: "add", label: dict.workspacePage.suggestions.addActivity, icon: Plus },
    {
      id: "duration",
      label: dict.workspacePage.suggestions.changeDuration,
      icon: Calendar,
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onSendPrompt?.(trimmed);
    setInput("");
  };

  return (
    <aside className="flex h-full flex-col rounded-[22px] border border-border bg-background/95 p-4 shadow-xs">
      <div className="mb-3 flex flex-col items-center text-center">
        <div className="w-full max-w-[170px] select-none">
          <Image
            src="/images/image-page2.png"
            alt={plan.preferences.city.name}
            width={340}
            height={240}
            className="h-auto w-full object-contain"
          />
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-accent" />
          <h2 className="text-[19px] font-bold tracking-tight text-foreground">
            {dict.workspacePage.chatTitle}
          </h2>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        <div className="flex items-start gap-2.5">
          <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface">
            <Compass className="h-3.5 w-3.5 text-foreground" />
          </span>
          <div className="rounded-2xl bg-selected/85 px-3.5 py-3 text-[13px] leading-relaxed text-foreground">
            <p className="font-semibold">
              {locale === "darija"
                ? `هاهو البرنامج ديالك في ${plan.preferences.city.name}!`
                : `Voici votre plan à ${plan.preferences.city.name} !`}
            </p>
            <p className="mt-1 text-muted">
              {locale === "darija"
                ? `برنامج متوازن ديال ${durationHours} سوايع بـ ${maxPerPerson} درهم تقريباً للواحد.`
                : `Un itinéraire équilibré de ${durationHours} heures autour de ${maxPerPerson} DH / pers.`}
            </p>
          </div>
        </div>

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
              msg.role === "user"
                ? "ml-8 bg-foreground text-background"
                : "mr-6 bg-surface text-foreground"
            )}
          >
            {msg.content}
          </div>
        ))}
      </div>

      {/* Suggestions */}
      <div className="mt-4 space-y-2 border-t border-border/70 pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          {dict.workspacePage.suggestionsLabel}
        </p>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setInput(s.label)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/80 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent/40 hover:bg-selected cursor-pointer"
              >
                <Icon className="h-3.5 w-3.5 text-accent" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="mt-3">
        <BeamSurface rounded="full">
          <div className="flex items-center gap-2 px-3 py-1.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={dict.workspacePage.chatPlaceholder}
              aria-label={dict.workspacePage.chatPlaceholder}
              className="h-9 flex-1 bg-transparent px-1 text-[13px] text-foreground placeholder:text-muted focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Envoyer"
              disabled={!input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-90 disabled:opacity-35 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </BeamSurface>
      </form>
    </aside>
  );
}
