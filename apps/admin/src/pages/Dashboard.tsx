import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import appDetailIconUrl from "../assets/app-detail.svg";
import appInfoIconUrl from "../assets/app-info.svg";
import { AdminNavigation } from "../components/AdminNavigation";
import { AdminSectionCard } from "../components/AdminSectionCard";
import { AppDetailForm } from "../components/AppDetailForm";
import { AppInfoForm } from "../components/AppInfoForm";
import type { SectionFormProps } from "../components/types";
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

export function Dashboard() {
  const [activeSection, setActiveSection] = useState<string>(
    sections[0]?.id ?? "",
  );

  const navigationItems = sections.map(({ id, title, icon }) => ({
    id,
    title,
    icon,
  }));

  const handleNavClick = useCallback((targetId: string) => {
    setActiveSection(targetId);
    const targetSection = document.getElementById(targetId);
    targetSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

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

  useEffect(() => {
    const sectionElements = Array.from(
      document.querySelectorAll<HTMLElement>("[data-section-id]"),
    );
    if (sectionElements.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        const current = visible[0]?.target as HTMLElement | undefined;
        if (current?.id) {
          setActiveSection(current.id);
        }
      },
      {
        threshold: [0.35, 0.6],
        rootMargin: "-30% 0px -30% 0px",
      },
    );

    sectionElements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  return (
    <main className="flex flex-1" style={{ paddingBottom: `${CONTENT_GAP}px` }}>
      <AdminNavigation
        sections={navigationItems}
        activeSectionId={activeSection}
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
