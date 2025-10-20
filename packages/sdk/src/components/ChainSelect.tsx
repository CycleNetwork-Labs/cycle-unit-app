import { forwardRef, useCallback, useEffect, useMemo, useState } from "react";

import chevronWhiteIcon from "../img/chevron-white.svg";
import { cn } from "../lib/utils";
import type { SupportedChain } from "../types/token";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

export interface ChainSelectProps {
  chains: SupportedChain[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  isLoading?: boolean;
}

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
  const [uncontrolledValue, setUncontrolledValue] = useState<
    string | undefined
  >(defaultValue);

  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : uncontrolledValue;
  const selectValue = currentValue ?? undefined;

  const selectedChain = useMemo(
    () => chains.find((chain) => chain.id === currentValue),
    [chains, currentValue]
  );

  const handleChange = useCallback(
    (nextValue: string) => {
      if (!isControlled) {
        setUncontrolledValue(nextValue);
      }
      onValueChange?.(nextValue);
    },
    [isControlled, onValueChange]
  );

  useEffect(() => {
    if (!isControlled) {
      setUncontrolledValue(defaultValue);
    }
  }, [defaultValue, isControlled]);

  const showLoadingPlaceholder = isLoading && chains.length === 0

  return (
    <Select
      value={selectValue}
      onValueChange={handleChange}
      disabled={disabled}
    >
      <SelectTrigger
        className={cn(
          'group flex h-auto w-auto items-center gap-[28px] rounded-[12px] border border-[#707070] bg-[#2e2e2e] px-2 py-2 text-white transition-none focus:border-[#707070] focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60',
          className,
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
          {isLoading ? <SelectSpinner /> : null}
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
  if (chain.icon && chain.icon.trim().length > 0) {
    return (
      <img
        src={chain.icon}
        alt={chain.name}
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

function SelectSpinner() {
  return (
    <span
      className="h-4 w-4 animate-spin rounded-full border-2 border-white/50 border-t-transparent"
      aria-hidden="true"
    />
  );
}
