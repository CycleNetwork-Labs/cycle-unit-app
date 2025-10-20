import type { CSSProperties } from "react";
import clsx from "clsx";

import type { AdminNavigationProps } from "../types/navigation";

const NAV_BUTTON_BASE_CLASS =
  "flex w-full items-center gap-3 border px-4 py-3 text-left text-sm font-semibold tracking-wide shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99]";

export function AdminNavigation({
  sections,
  activeSectionId,
  onNavigate,
  gradientBackground,
  width,
  leftOffset,
  topOffset,
  headerHeight,
  contentGap,
}: AdminNavigationProps) {
  const containerStyle: CSSProperties = {
    width: `${width}px`,
  };

  const spacerStyle: CSSProperties = {
    height: `${headerHeight}px`,
  };

  const asideStyle: CSSProperties = {
    width: `${width}px`,
    borderColor: "#efefef",
    position: "fixed",
    top: `${headerHeight + topOffset}px`,
    // left: `${leftOffset}px`,
    zIndex: 5,
    // paddingBottom: `${contentGap}px`,
  };

  return (
    <div className="shrink-0 bg-white" style={containerStyle}>
      <div style={spacerStyle} />
      <aside
        className="border bg-white"
        style={asideStyle}
        aria-label="Admin navigation"
      >
        <nav className="flex flex-col gap-3">
          {sections.map((section) => {
            const isActive = section.id === activeSectionId;
            const buttonClassName = clsx(NAV_BUTTON_BASE_CLASS, {
              "bg-white": !isActive,
              "border-transparent": isActive,
            });
            const buttonStyle: CSSProperties = {
              background: isActive ? gradientBackground : undefined,
              borderColor: isActive ? "transparent" : "#efefef",
              borderRadius: "1px",
              color: "#121212",
            };

            return (
              <button
                key={section.id}
                type="button"
                onClick={() => onNavigate(section.id)}
                className={buttonClassName}
                style={buttonStyle}
                aria-current={isActive ? "page" : undefined}
              >
                <img
                  src={section.icon}
                  alt=""
                  width={24}
                  height={24}
                  aria-hidden
                />
                <span>{section.title}</span>
              </button>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}
