import { forwardRef, useCallback, useMemo } from "react";

import { useControllableState } from "../hooks/useControllableState";
import { useCachedImage } from "../hooks/useCachedImage";
import chevronIcon from "../img/chevron.svg";
import { cn } from "../lib/utils";
import { LoadingSpinner } from "../ui/loading-spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import type { TokenSelectProps } from "../types/components/select";
import type { TokenOption } from "../types/token";

export function TokenSelect({
  tokens,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Select token",
  disabled,
  className,
  isLoading = false,
}: TokenSelectProps) {
  const [currentValue, setCurrentValue] = useControllableState<string>({
    value,
    defaultValue,
    onChange: onValueChange,
  });

  const selectValue =
    currentValue && currentValue.length > 0 ? currentValue : undefined;

  const selectedToken = useMemo(
    () => tokens.find((token) => token.value === currentValue),
    [currentValue, tokens]
  );

  const showLoadingPlaceholder = isLoading && tokens.length === 0;
  const hasTokens = tokens.length > 0;

  const handleChange = useCallback(
    (nextValue: string) => {
      setCurrentValue(nextValue);
    },
    [setCurrentValue]
  );

  return (
    <Select
      value={selectValue}
      onValueChange={handleChange}
      disabled={disabled}
    >
      <SelectTrigger
        className={cn(
          "group flex h-auto items-center justify-between gap-3 rounded-[12px] border border-[#707070] bg-[#1c1c1c] px-3 py-2 text-white transition-none focus:border-[#707070] focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60",
          className
        )}
      >
        <SelectValue asChild>
          <TokenTriggerDisplay
            token={selectedToken}
            placeholder={placeholder}
            isLoading={showLoadingPlaceholder}
            hasTokens={hasTokens}
          />
        </SelectValue>

        <div className="flex items-center gap-2">
          {isLoading ? <LoadingSpinner size="lg" /> : null}
          <img
            src={chevronIcon}
            alt=""
            className="h-6 w-6 flex-shrink-0 transition-transform duration-150 group-data-[state=open]:rotate-180"
          />
        </div>
      </SelectTrigger>
      <SelectContent className="border-[#707070] bg-[#1c1c1c] text-white">
        {hasTokens ? (
          tokens.map((token) => (
            <SelectItem
              key={token.value}
              value={token.value}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-white hover:bg-white/10 focus:bg-white/10 data-[state=checked]:bg-white/10 [&:not(:last-child)]:mb-1"
            >
              <span className="flex items-center gap-2">
                <TokenAvatar icon={token.icon} label={token.label} />
                <span className="text-[14px] font-extrabold leading-[18px] text-white">
                  {token.label}
                </span>
              </span>
            </SelectItem>
          ))
        ) : (
          <div className="px-3 py-2 text-sm text-[#8C8C8C]">
            No tokens available.
          </div>
        )}
      </SelectContent>
    </Select>
  );
}

interface TokenTriggerDisplayProps {
  token: TokenOption | undefined;
  placeholder: string;
  isLoading: boolean;
  hasTokens: boolean;
}

const TokenTriggerDisplay = forwardRef<
  HTMLSpanElement,
  TokenTriggerDisplayProps
>(({ token, placeholder, isLoading, hasTokens }, ref) => {
  if (!token) {
    return (
      <span ref={ref} className="text-sm font-medium text-[#707070]">
        {isLoading
          ? "Loading tokens…"
          : hasTokens
          ? placeholder
          : "No tokens available"}
      </span>
    );
  }

  return (
    <span ref={ref} className="flex items-center gap-2">
      <TokenAvatar icon={token.icon} label={token.label} />
      <span className="text-[14px] font-extrabold leading-[18px] text-white">
        {token.label}
      </span>
    </span>
  );
});

TokenTriggerDisplay.displayName = "TokenTriggerDisplay";

interface TokenAvatarProps {
  icon?: string;
  label: string;
}

function TokenAvatar({ icon, label }: TokenAvatarProps) {
  const trimmed = icon?.trim() ?? "";
  const { cachedSrc } = useCachedImage(trimmed || undefined);

  if (cachedSrc) {
    return (
      <img
        src={cachedSrc}
        alt={label}
        loading="lazy"
        className="h-8 w-8 flex-shrink-0 rounded-full object-cover"
      />
    );
  }

  const initials = label.trim().slice(0, 2).toUpperCase() || "?";

  return (
    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#3c3c3c] text-xs font-bold uppercase">
      {initials}
    </span>
  );
}
