import logoUrl from "../assets/logo.svg";

const HEADER_LINKS = ["Docs", "Github", "Login"];

type AdminHeaderProps = {
  horizontalPadding: number;
};

export function AdminHeader({ horizontalPadding }: AdminHeaderProps) {
  return (
    <header
      className="flex items-center justify-between text-white"
      style={{
        backgroundColor: "#121212",
        padding: `24px ${horizontalPadding}px`,
        position: "relative",
        zIndex: 10,
      }}
    >
      <div className="flex items-center gap-3">
        <img src={logoUrl} alt="Cycle Admin" className="h-10 w-auto" />
      </div>
      <div className="flex items-center gap-4">
        {HEADER_LINKS.map((label) => (
          <button
            key={label}
            type="button"
            className="text-sm font-bold uppercase tracking-wide text-white transition-opacity hover:opacity-80"
            style={{
              border: "1px solid #FFFFFF",
              padding: "12px 52px",
              background: "transparent",
              borderRadius: "1px",
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </header>
  );
}
