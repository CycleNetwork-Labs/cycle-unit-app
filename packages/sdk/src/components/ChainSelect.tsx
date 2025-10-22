import { forwardRef, useCallback, useMemo } from "react";

import { useControllableState } from "../hooks/useControllableState";
import chevronWhiteIcon from "../img/chevron-white.svg";
import { cn } from "../lib/utils";
import { useCachedImage } from "../hooks/useCachedImage";
import { LoadingSpinner } from "../ui/loading-spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import type { ChainSelectProps } from "../types/components/select";
import type { SupportedChain } from "../types/token";

export function ChainSelect({
  chains,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Select chain",
  disabled,
  className,
  isLoading = false,
}: ChainSelectProps) {
  const [currentValue, setCurrentValue] = useControllableState<string>({
    value,
    defaultValue,
    onChange: onValueChange,
  });

  const selectValue = currentValue ?? undefined;

  const selectedChain = useMemo(
    () => chains.find((chain) => chain.id === currentValue),
    [chains, currentValue]
  );

  const showLoadingPlaceholder = isLoading && chains.length === 0;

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
          "group flex h-auto w-auto items-center gap-[28px] rounded-[12px] border border-[#707070] bg-[#2e2e2e] px-2 py-2 text-white transition-none focus:border-[#707070] focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60",
          className
        )}
      >
        <SelectValue asChild>
          <ChainTriggerDisplay
            chain={selectedChain}
            placeholder={placeholder}
            isLoading={showLoadingPlaceholder}
          />
        </SelectValue>
        <div className="flex items-center gap-2">
          {isLoading ? <LoadingSpinner size="md" /> : null}
          <img
            src={chevronWhiteIcon}
            alt=""
            className="h-6 w-6 flex-shrink-0 transition-transform duration-150 group-data-[state=open]:rotate-180"
          />
        </div>
      </SelectTrigger>
      <SelectContent className="border-[#707070] bg-[#1c1c1c] text-white">
        {chains.map((chain) => (
          <SelectItem
            key={chain.id}
            value={chain.id}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-white hover:bg-white/10 focus:bg-white/10 data-[state=checked]:bg-white/10 [&:not(:last-child)]:mb-1"
          >
            <span className="flex items-center gap-2">
              <ChainAvatar chain={chain} />
              <span className="text-[14px] font-extrabold leading-[18px]">
                {chain.name}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface ChainTriggerDisplayProps {
  chain: SupportedChain | undefined;
  placeholder: string;
  isLoading: boolean;
}

const ChainTriggerDisplay = forwardRef<
  HTMLSpanElement,
  ChainTriggerDisplayProps
>(({ chain, placeholder, isLoading }, ref) => {
  if (!chain) {
    return (
      <span
        ref={ref}
        className="truncate text-[14px] font-extrabold leading-[18px] text-[#707070]"
      >
        {isLoading ? "Loading chains…" : placeholder}
      </span>
    );
  }

  return (
    <span ref={ref} className="flex items-center gap-2 text-left">
      <ChainAvatar chain={chain} />
      <span className="truncate text-[14px] font-extrabold leading-[18px]">
        {chain.name}
      </span>
    </span>
  );
});

ChainTriggerDisplay.displayName = "ChainTriggerDisplay";

function ChainAvatar({ chain }: { chain: SupportedChain }) {
  const iconSrc = chain.icon?.trim() ?? "";
  const { cachedSrc } = useCachedImage(iconSrc || undefined);

  if (cachedSrc) {
    return (
      <img
        src={cachedSrc}
        alt={chain.name}
        loading="lazy"
        className="h-8 w-8 flex-shrink-0 rounded-full object-contain"
      />
    );
  }

  const fallbackSource = chain.name || chain.slug || chain.id;
  const initials = fallbackSource.slice(0, 2).toUpperCase();

  return (
    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#3c3c3c] text-xs font-bold uppercase">
      {initials}
    </span>
  );
}
