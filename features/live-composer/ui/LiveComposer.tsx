"use client";

import { MAX_OUTING_MESSAGE_LENGTH } from "@/entities/outing";
import { ArrowUp, Calendar, Coins, Compass, Plus, Waves } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { BeamSurface } from "@/shared/ui";

interface LiveComposerProps {
  locale: "fr" | "darija";
  isUpdating: boolean;
  onSubmit: (text: string) => void;
}

const PLACEHOLDERS_FR = [
  "Posez une question ou demandez une modification...",
  "Raccourcir ou ajuster la durée de la sortie...",
  "Rendre la sortie plus économique...",
  "Ajouter une pause café avec vue sur mer...",
];

const PLACEHOLDERS_DARIJA = [
  "سولني ولا بدل شي حاجة في الخرجة...",
  "نبدلو المدة ديال الخرجة ولا التوقيت...",
  "زيد لينا شي قهوة فيها منظر على البحر...",
  "بدل لينا المطعم بشي حاجة أرخص...",
];

export function LiveComposer({ locale, isUpdating, onSubmit }: LiveComposerProps) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const placeholders = locale === "darija" ? PLACEHOLDERS_DARIJA : PLACEHOLDERS_FR;
  const isExpanded = focused || value.trim().length > 0 || showSuggestions;

  useEffect(() => {
    const id = window.setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % placeholders.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [placeholders.length]);

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(140, el.scrollHeight)}px`;
    }
  };

  const submitText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isUpdating) return;
    onSubmit(trimmed);
    setValue("");
    setShowSuggestions(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitText(value);
    }
  };

  const suggestions =
    locale === "darija"
      ? [
          { label: "أرخص شوية", icon: Coins },
          { label: "بدل المدة", icon: Calendar },
          { label: "زيد نشاط آخر", icon: Plus },
          { label: "بلاصة على البحر", icon: Waves },
        ]
      : [
          { label: "Moins cher", icon: Coins },
          { label: "Changer la durée", icon: Calendar },
          { label: "Ajouter une activité", icon: Plus },
          { label: "Option vue mer", icon: Waves },
          { label: "Plus calme", icon: Compass },
        ];

  return (
    <div className="space-y-2.5">
      {/* Staggered Blur Suggestions */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2 }}
            className="flex flex-wrap gap-2"
          >
            {suggestions.map((s, idx) => {
              const Icon = s.icon;
              return (
                <motion.button
                  key={s.label}
                  type="button"
                  initial={{ opacity: 0, filter: "blur(6px)", y: 4 }}
                  animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.035 }}
                  onClick={() => submitText(s.label)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/90 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent/45 hover:bg-selected cursor-pointer"
                >
                  <Icon className="h-3.5 w-3.5 text-accent" />
                  <span>{s.label}</span>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable Thin-to-Tall Composer (No Audio Button) */}
      <BeamSurface rounded={isExpanded ? "2xl" : "full"} showBeam={false} className="focus-within:border-foreground/45">
        <div
          className={cn(
            "flex items-end gap-2 px-3 transition-all duration-200",
            isExpanded ? "py-2.5" : "py-1.5"
          )}
        >
          <button
            type="button"
            onClick={() => setShowSuggestions((prev) => !prev)}
            aria-label="Suggestions"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-muted transition-colors hover:text-foreground cursor-pointer"
          >
            <Plus
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                showSuggestions && "rotate-45 text-accent"
              )}
            />
          </button>

          <div className="relative flex-1 py-1.5">
            {!value && (
              <AnimatePresence mode="wait">
                <motion.span
                  key={placeholderIdx}
                  initial={{ opacity: 0, filter: "blur(5px)", y: 4 }}
                  animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                  exit={{ opacity: 0, filter: "blur(5px)", y: -4 }}
                  transition={{ duration: 0.28 }}
                  className="pointer-events-none absolute inset-x-1 top-1.5 truncate text-[14px] text-muted"
                >
                  {placeholders[placeholderIdx]}
                </motion.span>
              </AnimatePresence>
            )}
            <textarea
              ref={textareaRef}
              rows={1}
              maxLength={MAX_OUTING_MESSAGE_LENGTH}
              value={value}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyDown}
              aria-label={placeholders[0]}
              className="block max-h-[140px] w-full resize-none bg-transparent px-1 text-[14px] leading-relaxed text-foreground focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => submitText(value)}
            disabled={!value.trim() || isUpdating}
            aria-label="Envoyer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-all hover:opacity-90 disabled:opacity-35 disabled:hover:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowUp className="h-4.5 w-4.5" />
          </button>
        </div>
      </BeamSurface>
    </div>
  );
}
