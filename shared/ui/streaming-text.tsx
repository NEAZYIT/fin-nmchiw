"use client";

import { motion, useReducedMotion } from "motion/react";
import { Fragment, memo, useEffect, useEffectEvent, useState, type ReactNode } from "react";

interface StreamingTextProps {
  text: string;
  isStreaming?: boolean;
  className?: string;
}

const StreamedWord = memo(function StreamedWord({
  word,
  trailingSpace,
  useMotion,
  animateIn,
}: {
  word: string;
  trailingSpace: boolean;
  useMotion: boolean;
  animateIn: boolean;
}) {
  const suffix = trailingSpace ? " " : "";
  if (!useMotion) {
    return (
      <span>
        {word}
        {suffix}
      </span>
    );
  }

  return (
    <motion.span
      initial={animateIn ? { opacity: 0.2, filter: "blur(5px)" } : false}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="inline"
    >
      {word}
      {suffix}
    </motion.span>
  );
});

function renderInlineFormatting(
  line: string,
  useMotion: boolean,
  animateNew: boolean
): ReactNode[] {
  // Handle markdown links [label](https://...), bold **text**, and italic *text*
  const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  return tokens.map((token, tIdx) => {
    if (!token) return null;
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={`b-${tIdx}`} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (
      token.length > 2 &&
      token.startsWith("*") &&
      token.endsWith("*") &&
      !token.startsWith("**")
    ) {
      return (
        <em key={`i-${tIdx}`} className="italic text-foreground/95">
          {token.slice(1, -1)}
        </em>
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
    if (/^\s+$/.test(token)) {
      return <Fragment key={`ws-${tIdx}`}>{token}</Fragment>;
    }

    const hasLeadingSpace = /^\s/.test(token);
    const hasTrailingSpace = /\s$/.test(token);
    const words = token.trim().split(/\s+/).filter(Boolean);
    return (
      <Fragment key={`t-${tIdx}`}>
        {hasLeadingSpace ? " " : null}
        {words.map((w, wIdx) => (
          <StreamedWord
            key={`w-${tIdx}-${wIdx}`}
            word={w}
            trailingSpace={wIdx < words.length - 1 || hasTrailingSpace}
            useMotion={useMotion}
            animateIn={animateNew}
          />
        ))}
      </Fragment>
    );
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
  const reducedMotion = useReducedMotion();
  const [hasStreamed, setHasStreamed] = useState(isStreaming);
  const [prevText, setPrevText] = useState(text);
  const [visibleLength, setVisibleLength] = useState(() =>
    isStreaming && !reducedMotion ? 0 : text.length
  );

  if (isStreaming && !hasStreamed) {
    setHasStreamed(true);
  }
  if (text !== prevText) {
    const isAppend = text.startsWith(prevText);
    setPrevText(text);
    if (!isAppend) {
      setVisibleLength(isStreaming && !reducedMotion ? 0 : text.length);
    } else if (!isStreaming || reducedMotion) {
      setVisibleLength(text.length);
    }
  } else if ((!isStreaming || reducedMotion) && visibleLength < text.length) {
    setVisibleLength(text.length);
  }

  const reveal = isStreaming && !reducedMotion;
  const useMotion = (hasStreamed || isStreaming) && !reducedMotion;

  const showNextWord = useEffectEvent(() =>
    setVisibleLength((previous) => {
      if (previous >= text.length) return previous;
      const remaining = text.slice(previous);
      const word = remaining.match(/^\s*\S+\s*/);
      return word ? previous + word[0].length : text.length;
    })
  );
  useEffect(() => {
    if (!reveal) return;
    const timer = window.setInterval(() => showNextWord(), 35);
    return () => window.clearInterval(timer);
  }, [reveal]);

  const clampedVisible = Math.min(visibleLength, text.length);
  const lines = (reveal ? text.slice(0, clampedVisible) : text).split("\n");

  return (
    <div className={`space-y-1.5 leading-relaxed ${className}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={`sp-${idx}`} className="h-1" />;

        if (trimmed.startsWith("### ")) {
          return (
            <h3 key={`h-${idx}`} dir="auto" className="text-[15px] font-bold text-foreground">
              {renderInlineFormatting(trimmed.slice(4), useMotion, useMotion)}
            </h3>
          );
        }

        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={`li-${idx}`} dir="auto" className="flex items-start gap-2 ps-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <p className="flex-1">{renderInlineFormatting(trimmed.slice(2), useMotion, useMotion)}</p>
            </div>
          );
        }

        return (
          <p key={`p-${idx}`} dir="auto">
            {renderInlineFormatting(trimmed, useMotion, useMotion)}
            {isStreaming && idx === lines.length - 1 && (
              <span className="ms-1 inline-block h-3.5 w-1.5 animate-pulse rounded-full bg-gradient-to-t from-accent to-accent/30 align-middle" />
            )}
          </p>
        );
      })}
    </div>
  );
}
