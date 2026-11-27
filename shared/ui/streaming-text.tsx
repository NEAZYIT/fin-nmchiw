"use client";

import { motion } from "motion/react";
import { memo, type ReactNode } from "react";

interface StreamingTextProps {
  text: string;
  isStreaming?: boolean;
  className?: string;
}

const StreamedWord = memo(function StreamedWord({
  word,
  animateIn,
}: {
  word: string;
  animateIn: boolean;
}) {
  if (!animateIn) {
    return <span>{word} </span>;
  }

  return (
    <motion.span
      initial={{ opacity: 0.2, filter: "blur(5px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="inline"
    >
      {word}{" "}
    </motion.span>
  );
});

function renderInlineFormatting(
  line: string,
  animateWords: boolean
): ReactNode[] {
  // Handle markdown links [label](https://...) and bold **text**
  const tokens = line.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  return tokens.map((token, tIdx) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={`b-${tIdx}`} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    }
    const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={`a-${tIdx}`}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-accent underline underline-offset-2 hover:opacity-85"
        >
          {linkMatch[1]}
        </a>
      );
    }

    const words = token.split(" ").filter(Boolean);
    return words.map((w, wIdx) => (
      <StreamedWord
        key={`w-${tIdx}-${wIdx}-${w}`}
        word={w}
        animateIn={animateWords}
      />
    ));
  });
}

/**
 * 60 FPS word-by-word streaming text renderer.
 * Previously rendered words keep stable identities and never re-animate;
 * newly streamed words reveal with a subtle blur-to-sharp transition.
 */
export function StreamingText({
  text,
  isStreaming = false,
  className = "",
}: StreamingTextProps) {
  const lines = text.split("\n");

  return (
    <div className={`space-y-1.5 leading-relaxed ${className}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={`sp-${idx}`} className="h-1" />;

        if (trimmed.startsWith("### ")) {
          return (
            <h3 key={`h-${idx}`} className="text-[15px] font-bold text-foreground">
              {renderInlineFormatting(trimmed.slice(4), isStreaming)}
            </h3>
          );
        }

        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={`li-${idx}`} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <p className="flex-1">{renderInlineFormatting(trimmed.slice(2), isStreaming)}</p>
            </div>
          );
        }

        return (
          <p key={`p-${idx}`}>
            {renderInlineFormatting(trimmed, isStreaming)}
            {isStreaming && idx === lines.length - 1 && (
              <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse rounded-full bg-gradient-to-t from-accent to-accent/30 align-middle" />
            )}
          </p>
        );
      })}
    </div>
  );
}
