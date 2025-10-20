import { useCallback, useEffect, useRef, useState } from "react";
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

const SCROLL_ACTIVE_OFFSET = HEADER_HEIGHT + 32;

export function Dashboard() {
  const [activeSection, setActiveSection] = useState<string>(
    sections[0]?.id ?? "",
  );
  const activeSectionRef = useRef(activeSection);
  const scrollRafRef = useRef<number | undefined>(undefined);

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
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  useEffect(() => {
    const sectionElements = sections
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element));

    if (sectionElements.length === 0) {
      return;
    }

    const determineActiveSection = () => {
      let currentId = sectionElements[0].id;

      for (const element of sectionElements) {
        const rect = element.getBoundingClientRect();
        if (rect.top - SCROLL_ACTIVE_OFFSET <= 0) {
          currentId = element.id;
        } else {
          break;
        }
      }

      if (currentId !== activeSectionRef.current) {
        activeSectionRef.current = currentId;
        setActiveSection(currentId);
      }
    };

    const handleScroll = () => {
      if (scrollRafRef.current !== undefined) {
        cancelAnimationFrame(scrollRafRef.current);
      }
      scrollRafRef.current = requestAnimationFrame(determineActiveSection);
    };

    determineActiveSection();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (scrollRafRef.current !== undefined) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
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
