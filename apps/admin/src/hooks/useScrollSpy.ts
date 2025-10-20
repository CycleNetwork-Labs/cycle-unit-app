import { useCallback, useEffect, useRef, useState } from "react";

interface UseScrollSpyOptions {
  sectionIds: readonly string[];
  offset: number;
  initialId?: string;
}

const MANUAL_OVERRIDE_TIMEOUT_MS = 800;

export function useScrollSpy({
  sectionIds,
  offset,
  initialId,
}: UseScrollSpyOptions) {
  const [activeId, setActiveId] = useState(() => initialId ?? sectionIds[0] ?? "");
  const frameRef = useRef<number>();
  const manualOverrideIdRef = useRef<string | null>(null);
  const manualOverrideTimerRef = useRef<number>();

  const updateActiveSection = useCallback(
    (elements: HTMLElement[]) => {
      if (elements.length === 0) {
        return;
      }

      let currentId = elements[0].id;

      for (const element of elements) {
        const rect = element.getBoundingClientRect();
        if (rect.top - offset <= 0) {
          currentId = element.id;
        } else {
          break;
        }
      }

      const targetId = manualOverrideIdRef.current;

      if (targetId !== null && targetId !== currentId) {
        return;
      }

      if (targetId !== null && targetId === currentId) {
        if (manualOverrideTimerRef.current !== undefined) {
          window.clearTimeout(manualOverrideTimerRef.current);
          manualOverrideTimerRef.current = undefined;
        }
        manualOverrideIdRef.current = null;
      }

      setActiveId((previous) => (previous === currentId ? previous : currentId));
    },
    [offset]
  );

  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element));

    if (elements.length === 0) {
      return;
    }

    const handleScroll = () => {
      if (frameRef.current !== undefined) {
        cancelAnimationFrame(frameRef.current);
      }
      frameRef.current = requestAnimationFrame(() => updateActiveSection(elements));
    };

    updateActiveSection(elements);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (frameRef.current !== undefined) {
        cancelAnimationFrame(frameRef.current);
      }
      if (manualOverrideTimerRef.current !== undefined) {
        window.clearTimeout(manualOverrideTimerRef.current);
        manualOverrideTimerRef.current = undefined;
      }
    };
  }, [sectionIds, updateActiveSection]);

  const manuallyActivate = useCallback((id: string) => {
    manualOverrideIdRef.current = id;
    if (manualOverrideTimerRef.current !== undefined) {
      window.clearTimeout(manualOverrideTimerRef.current);
    }
    manualOverrideTimerRef.current = window.setTimeout(() => {
      manualOverrideIdRef.current = null;
      manualOverrideTimerRef.current = undefined;
    }, MANUAL_OVERRIDE_TIMEOUT_MS);
    setActiveId(id);
  }, []);

  return { activeId, setActiveId: manuallyActivate } as const;
}
