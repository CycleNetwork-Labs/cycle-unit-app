import * as React from 'react'

import chevronIcon from '../img/chevron.svg'
import { cn } from '../lib/utils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select'
import type { TokenOption } from '../types/token'

export interface TokenSelectProps {
  tokens: TokenOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function TokenSelect({
  tokens,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Select token',
  disabled,
  className,
}: TokenSelectProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState<
    string | undefined
  >(defaultValue)

  const isControlled = value !== undefined
  const currentValue = isControlled ? value : uncontrolledValue
  const selectValue = currentValue ?? undefined

  const selectedToken = React.useMemo(
    () => tokens.find((token) => token.value === currentValue),
    [currentValue, tokens],
  )

  const handleChange = React.useCallback(
    (nextValue: string) => {
      if (!isControlled) {
        setUncontrolledValue(nextValue)
      }
      onValueChange?.(nextValue)
    },
    [isControlled, onValueChange],
  )

  React.useEffect(() => {
    if (!isControlled) {
      setUncontrolledValue(defaultValue)
    }
  }, [defaultValue, isControlled])

  return (
    <Select
      value={selectValue}
      onValueChange={handleChange}
      disabled={disabled}
    >
      <SelectTrigger
        className={cn(
          'group flex h-auto items-center justify-between gap-3 rounded-[12px] border border-[#707070] bg-[#1c1c1c] px-3 py-2 text-white transition-none focus:border-[#707070] focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60',
          className,
        )}
      >
        <SelectValue asChild>
          <TokenTriggerDisplay
            token={selectedToken}
            placeholder={placeholder}
          />
        </SelectValue>

        <img
          src={chevronIcon}
          alt=""
          className="h-6 w-6 flex-shrink-0 transition-transform duration-150 group-data-[state=open]:rotate-180"
        />
      </SelectTrigger>
      <SelectContent className="border-[#707070] bg-[#1c1c1c] text-white">
        {tokens.map((token) => (
          <SelectItem
            key={token.value}
            value={token.value}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-white hover:bg-white/10 focus:bg-white/10 data-[state=checked]:bg-white/10 [&:not(:last-child)]:mb-1"
          >
            <span className="flex items-center gap-2">
              <img
                src={token.icon}
                alt=""
                className="h-8 w-8 flex-shrink-0 rounded-full object-cover"
              />
              <span className="text-[14px] font-extrabold leading-[18px] text-white">
                {token.label}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

interface TokenTriggerDisplayProps {
  token: TokenOption | undefined
  placeholder: string
}

const TokenTriggerDisplay = React.forwardRef<
  HTMLSpanElement,
  TokenTriggerDisplayProps
>(({ token, placeholder }, ref) => {
  if (!token) {
    return (
      <span ref={ref} className="text-sm font-medium text-[#707070]">
        {placeholder}
      </span>
    )
  }

  return (
    <span ref={ref} className="flex items-center gap-2">
      <img
        src={token.icon}
        alt=""
        className="h-8 w-8 flex-shrink-0 rounded-full object-cover"
      />
      <span className="text-[14px] font-extrabold leading-[18px] text-white">
        {token.label}
      </span>
    </span>
  )
})

TokenTriggerDisplay.displayName = 'TokenTriggerDisplay'
