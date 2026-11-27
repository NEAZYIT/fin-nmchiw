import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none min-h-[44px]",
  {
    variants: {
      variant: {
        primary:
          "bg-foreground text-background hover:opacity-90 active:scale-[0.98] shadow-xs",
        secondary:
          "bg-surface text-foreground border border-border hover:bg-selected/60 active:scale-[0.98]",
        ghost:
          "text-muted hover:text-foreground hover:bg-surface active:scale-[0.98]",
        outline:
          "border border-border bg-background text-foreground hover:bg-surface active:scale-[0.98]",
      },
      size: {
        default: "h-11 px-6 py-2.5",
        sm: "h-9 min-h-[36px] px-4 text-xs",
        lg: "h-12 px-7 text-base",
        icon: "h-10 w-10 min-h-[40px] p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
