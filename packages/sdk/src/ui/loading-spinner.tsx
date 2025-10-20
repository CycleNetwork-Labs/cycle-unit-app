import { cn } from "../lib/utils";

type SpinnerSize = "sm" | "md" | "lg";

const CONTAINER_SIZE: Record<SpinnerSize, string> = {
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-8 w-8",
};

const INDICATOR_SIZE: Record<SpinnerSize, string> = {
  sm: "h-3 w-3 border",
  md: "h-4 w-4 border-2",
  lg: "h-5 w-5 border-2",
};

export interface LoadingSpinnerProps {
  size?: SpinnerSize;
  className?: string;
  indicatorClassName?: string;
}

export function LoadingSpinner({
  size = "md",
  className,
  indicatorClassName,
}: LoadingSpinnerProps) {
  return (
    <span
      className={cn(
        "flex items-center justify-center",
        CONTAINER_SIZE[size],
        className
      )}
      aria-hidden="true"
    >
      <span
        className={cn(
          "animate-spin rounded-full border-white/50 border-t-transparent",
          INDICATOR_SIZE[size],
          indicatorClassName
        )}
      />
    </span>
  );
}
