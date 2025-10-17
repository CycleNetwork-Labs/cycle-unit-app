type NavigationSection = {
  id: string;
  title: string;
  icon: string;
};

type AdminNavigationProps = {
  sections: NavigationSection[];
  activeSectionId: string;
  onNavigate: (id: string) => void;
  gradientBackground: string;
  width: number;
  leftOffset: number;
  topOffset: number;
  headerHeight: number;
  contentGap: number;
};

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
  return (
    <div
      className="shrink-0"
      style={{
        width: `${width}px`,
      }}
    >
      <div style={{ height: `${headerHeight}px` }} />
      <aside
        className="border bg-white"
        style={{
          width: `${width}px`,
          borderColor: "#efefef",
          position: "fixed",
          top: `${headerHeight + 32}px`,
          zIndex: 5,
        }}
        aria-label="Admin navigation"
      >
        <nav className="flex flex-col gap-3">
          {sections.map((section) => {
            const isActive = section.id === activeSectionId;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => onNavigate(section.id)}
                className={`flex w-full items-center gap-3 border px-4 py-3 text-left text-sm font-semibold uppercase tracking-wide shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99] ${
                  isActive ? "border-transparent" : "bg-white"
                }`}
                style={{
                  background: isActive ? gradientBackground : undefined,
                  borderColor: isActive ? "transparent" : "#efefef",
                  borderRadius: "1px",
                  color: "#121212",
                }}
              >
                <img
                  src={section.icon}
                  alt=""
                  style={{ width: 24, height: 24 }}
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
