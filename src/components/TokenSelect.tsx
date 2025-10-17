import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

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
  isLoading?: boolean
}

export function TokenSelect({
  tokens,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Select token',
  disabled,
  className,
  isLoading = false,
}: TokenSelectProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState<
    string | undefined
  >(defaultValue)

  const isControlled = value !== undefined
  const currentValue = isControlled ? value : uncontrolledValue
  const selectValue =
    currentValue && currentValue.length > 0 ? currentValue : undefined

  const selectedToken = useMemo(
    () => tokens.find((token) => token.value === currentValue),
    [currentValue, tokens],
  )

  const handleChange = useCallback(
    (nextValue: string) => {
      if (!isControlled) {
        setUncontrolledValue(nextValue)
      }
      onValueChange?.(nextValue)
    },
    [isControlled, onValueChange],
  )

  useEffect(() => {
    if (!isControlled) {
      setUncontrolledValue(defaultValue)
    }
  }, [defaultValue, isControlled])

  const showLoadingPlaceholder = isLoading && tokens.length === 0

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
            isLoading={showLoadingPlaceholder}
          />
        </SelectValue>

        <div className="flex items-center gap-2">
          {isLoading ? <SelectSpinner /> : null}
          <img
            src={chevronIcon}
            alt=""
            className="h-6 w-6 flex-shrink-0 transition-transform duration-150 group-data-[state=open]:rotate-180"
          />
        </div>
      </SelectTrigger>
      <SelectContent className="border-[#707070] bg-[#1c1c1c] text-white">
        {tokens.map((token) => (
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
        ))}
      </SelectContent>
    </Select>
  )
}

interface TokenTriggerDisplayProps {
  token: TokenOption | undefined
  placeholder: string
  isLoading: boolean
}

const TokenTriggerDisplay = forwardRef<
  HTMLSpanElement,
  TokenTriggerDisplayProps
>(({ token, placeholder, isLoading }, ref) => {
  if (!token) {
    return (
      <span ref={ref} className="text-sm font-medium text-[#707070]">
        {isLoading ? 'Loading tokens…' : placeholder}
      </span>
    )
  }

  return (
    <span ref={ref} className="flex items-center gap-2">
      <TokenAvatar icon={token.icon} label={token.label} />
      <span className="text-[14px] font-extrabold leading-[18px] text-white">
        {token.label}
      </span>
    </span>
  )
})

TokenTriggerDisplay.displayName = 'TokenTriggerDisplay'

interface TokenAvatarProps {
  icon?: string
  label: string
}

function TokenAvatar({ icon, label }: TokenAvatarProps) {
  if (icon && icon.trim().length > 0) {
    return (
      <img
        src={icon}
        alt={label}
        className="h-8 w-8 flex-shrink-0 rounded-full object-cover"
      />
    )
  }

  const initials = label.trim().slice(0, 2).toUpperCase() || '?'

  return (
    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#3c3c3c] text-xs font-bold uppercase">
      {initials}
    </span>
  )
}

function SelectSpinner() {
  return (
    <span className="flex h-8 w-8 items-center justify-center" aria-hidden="true">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/50 border-t-transparent" />
    </span>
  )
}
