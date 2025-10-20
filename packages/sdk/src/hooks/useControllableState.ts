import { useCallback, useEffect, useState } from "react";

interface UseControllableStateOptions<T> {
  value?: T;
  defaultValue?: T;
  onChange?: (nextValue: T) => void;
}

type UseControllableStateReturn<T> = readonly [
  T | undefined,
  (nextValue: T | undefined) => void,
  boolean
];

export function useControllableState<T>(
  options: UseControllableStateOptions<T>
): UseControllableStateReturn<T> {
  const { value, defaultValue, onChange } = options;
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<T | undefined>(
    defaultValue
  );

  useEffect(() => {
    if (isControlled) {
      return;
    }
    setInternalValue(defaultValue);
  }, [defaultValue, isControlled]);

  const currentValue = isControlled ? value : internalValue;

  const setValue = useCallback(
    (nextValue: T | undefined) => {
      if (!isControlled) {
        setInternalValue(nextValue);
      }
      if (nextValue !== undefined) {
        onChange?.(nextValue);
      }
    },
    [isControlled, onChange]
  );

  return [currentValue, setValue, isControlled] as const;
}
