import { useEffect, useMemo, useState } from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import clsx from "clsx";
import chevronIconUrl from "cycle-unit/img/chevron.svg";
import selectedIconUrl from "cycle-unit/img/selected.svg";

import type { ChainOption, ChainSelectProps } from "../types/chain";

import "./ChainSelect.css";

export function ChainSelect({
  chains,
  name,
  defaultValue,
  placeholder = "Select chain",
  triggerClassName,
  className,
}: ChainSelectProps) {
  const firstValue = chains[0]?.id ?? "";
  const [value, setValue] = useState(defaultValue ?? firstValue);

  useEffect(() => {
    if (
      defaultValue &&
      defaultValue !== value &&
      chains.some((chain) => chain.id === defaultValue)
    ) {
      setValue(defaultValue);
      return;
    }

    if (!defaultValue && !chains.some((chain) => chain.id === value)) {
      setValue(firstValue);
    }
  }, [chains, defaultValue, firstValue, value]);

  const selectedChain = useMemo(
    () => chains.find((chain) => chain.id === value),
    [chains, value]
  );

  return (
    <div className={clsx("chain-select", className)}>
      <SelectPrimitive.Root value={value} onValueChange={setValue} name={name}>
        <SelectPrimitive.Trigger
          className={clsx(
            "chain-select__trigger flex items-center justify-between gap-3 rounded border border-transparent bg-[#efefef] px-4 py-3 text-left text-base text-[#121212] transition-all focus-visible:border-[#33fc00] focus-visible:shadow-[0_0_0_2px_rgba(51,252,0,0.2)] data-[placeholder]:text-[#9b9b9b]",
            triggerClassName
          )}
        >
          {selectedChain ? (
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={selectedChain.icon}
                alt={`${selectedChain.tokenSymbol} icon`}
                className="h-8 w-8 flex-shrink-0"
              />
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold uppercase tracking-wide text-[#121212]">
                  {selectedChain.tokenSymbol}
                </span>
                <span className="truncate text-xs text-[#555555]">
                  {selectedChain.label}
                </span>
              </div>
            </div>
          ) : (
            <span className="text-sm text-[#9b9b9b]">{placeholder}</span>
          )}
          <SelectPrimitive.Icon>
            <img
              src={chevronIconUrl}
              alt=""
              aria-hidden="true"
              className="h-3 w-3 flex-shrink-0"
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            className="chain-select__content z-[200] mt-2 overflow-hidden rounded-md border border-[#c9c9c9] shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-90 data-[state=open]:zoom-in-95"
            position="popper"
            align="start"
            sideOffset={6}
          >
            <SelectPrimitive.Viewport
              className="chain-select__viewport max-h-64 w-full p-1"
            >
              <SelectPrimitive.Group>
                {chains.map((chain) => (
                  <SelectPrimitive.Item
                    key={chain.id}
                    value={chain.id}
                    className="chain-select__item relative flex w-full cursor-pointer select-none items-center justify-between gap-3 rounded px-3 py-2 text-sm outline-none transition-colors focus:bg-[#c7c7c7] focus:text-[#121212]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={chain.icon}
                        alt=""
                        aria-hidden="true"
                        className="h-7 w-7 flex-shrink-0"
                      />
                      <div className="flex min-w-0 flex-col">
                        <span className="text-sm font-semibold uppercase tracking-wide text-[#121212]">
                          {chain.tokenSymbol}
                        </span>
                        <span className="truncate text-xs text-[#555555]">
                          {chain.label}
                        </span>
                      </div>
                    </div>
                    <SelectPrimitive.ItemIndicator className="flex h-4 w-4 items-center justify-center">
                      <img
                        src={selectedIconUrl}
                        alt=""
                        aria-hidden="true"
                        className="h-4 w-4"
                      />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                ))}
              </SelectPrimitive.Group>
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}
