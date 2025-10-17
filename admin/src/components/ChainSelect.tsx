import { useEffect, useMemo, useState } from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import clsx from "clsx";
import chevronIconUrl from "../../../src/img/chevron.svg";
import selectedIconUrl from "../../../src/img/selected.svg";

export type ChainOption = {
  id: string;
  label: string;
  tokenSymbol: string;
  icon: string;
};

type ChainSelectProps = {
  chains: ChainOption[];
  name: string;
  defaultValue?: string;
  placeholder?: string;
  triggerClassName?: string;
  className?: string;
};

export function ChainSelect({
  chains,
  name,
  defaultValue,
  placeholder = "Select chain",
  triggerClassName,
  className,
}: ChainSelectProps) {
  const selectWidth = 390;
  const menuBackground = "#dcdcdc";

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
    <div
      className={clsx("w-[390px]", className)}
      style={{ width: `${selectWidth}px` }}
    >
      <SelectPrimitive.Root value={value} onValueChange={setValue} name={name}>
        <SelectPrimitive.Trigger
          className={clsx(
            "flex w-full items-center justify-between gap-3 rounded border border-transparent bg-[#efefef] px-4 py-3 text-left text-base text-[#121212] transition-all focus-visible:border-[#33fc00] focus-visible:shadow-[0_0_0_2px_rgba(51,252,0,0.2)] data-[placeholder]:text-[#9b9b9b]",
            triggerClassName
          )}
          style={{ width: `${selectWidth}px` }}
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
            className="z-[200] mt-2 w-full overflow-hidden rounded-md border border-[#c9c9c9] bg-[#dcdcdc] shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-90 data-[state=open]:zoom-in-95"
            position="popper"
            align="start"
            sideOffset={6}
            style={{
              width: `${selectWidth}px`,
              backgroundColor: menuBackground,
            }}
          >
            <SelectPrimitive.Viewport
              className="max-h-64 w-full bg-[#dcdcdc] p-1"
              style={{ backgroundColor: menuBackground }}
            >
              <SelectPrimitive.Group>
                {chains.map((chain) => (
                  <SelectPrimitive.Item
                    key={chain.id}
                    value={chain.id}
                    className="relative flex w-full cursor-pointer select-none items-center justify-between gap-3 rounded bg-[#dcdcdc] px-3 py-2 text-sm outline-none transition-colors focus:bg-[#c7c7c7] focus:text-[#121212]"
                    style={{ backgroundColor: menuBackground }}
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
