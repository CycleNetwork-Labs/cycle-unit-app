import { useCallback, useMemo } from "react";
import type { FormEvent } from "react";
import appDetailIconUrl from "../assets/app-detail.svg";
import appInfoIconUrl from "../assets/app-info.svg";
import { AdminNavigation } from "../components/AdminNavigation";
import { AdminSectionCard } from "../components/AdminSectionCard";
import { AppDetailForm } from "../components/AppDetailForm";
import { AppInfoForm } from "../components/AppInfoForm";
import { useScrollSpy } from "../hooks/useScrollSpy";
import type { SectionFormProps } from "../types/forms";
import type { NavigationSection } from "../types/navigation";
import {
  CONTENT_GAP,
  HEADER_HEIGHT,
  NAV_GRADIENT_BACKGROUND,
  NAV_TOP_OFFSET,
  NAV_WIDTH,
  PAGE_PADDING_X,
  SECTION_MIN_HEIGHT,
} from "../constants/layout";

type SectionComponent = (props: SectionFormProps) => JSX.Element;

type SectionConfig = {
  id: string;
  title: string;
  icon: string;
  Form: SectionComponent;
};

const sections: SectionConfig[] = [
  {
    id: "app-info",
    title: "App Info",
    icon: appInfoIconUrl,
    Form: AppInfoForm,
  },
  {
    id: "app-detail",
    title: "App Detail",
    icon: appDetailIconUrl,
    Form: AppDetailForm,
  },
];

const SCROLL_ACTIVE_OFFSET = HEADER_HEIGHT + NAV_TOP_OFFSET;

export function Dashboard() {
  const sectionIds = useMemo(
    () => sections.map((section) => section.id),
    [],
  );

  const { activeId, setActiveId } = useScrollSpy({
    sectionIds,
    offset: SCROLL_ACTIVE_OFFSET,
    initialId: sections[0]?.id,
  });

  const navigationItems = useMemo<NavigationSection[]>(
    () => sections.map(({ id, title, icon }) => ({ id, title, icon })),
    [],
  );

  const handleNavClick = useCallback(
    (targetId: string) => {
      setActiveId(targetId);
      const targetSection = document.getElementById(targetId);
      targetSection?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [setActiveId],
  );

  const createSubmitHandler = useCallback(
    (formLabel: string) => (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());
      console.info(`[admin] ${formLabel} submitted`, data);
    },
    [],
  );

  return (
    <main className="flex flex-1" style={{ paddingBottom: `${CONTENT_GAP}px` }}>
      <AdminNavigation
        sections={navigationItems}
        activeSectionId={activeId}
        onNavigate={handleNavClick}
        gradientBackground={NAV_GRADIENT_BACKGROUND}
        width={NAV_WIDTH}
        topOffset={NAV_TOP_OFFSET}
        leftOffset={PAGE_PADDING_X}
        headerHeight={HEADER_HEIGHT}
        contentGap={CONTENT_GAP}
      />

      <section
        className="flex flex-1 flex-col gap-12"
        style={{ paddingRight: `${PAGE_PADDING_X}px` }}
      >
        {sections.map((section) => {
          const SectionForm = section.Form;
          return (
            <AdminSectionCard
              key={section.id}
              id={section.id}
              title={section.title}
              icon={section.icon}
              minHeight={SECTION_MIN_HEIGHT}
            >
              <SectionForm
                onSubmit={createSubmitHandler(section.title)}
                formLabel={section.title}
              />
            </AdminSectionCard>
          );
        })}
      </section>
    </main>
  );
}
