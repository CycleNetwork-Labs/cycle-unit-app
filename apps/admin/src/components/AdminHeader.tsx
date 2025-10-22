import type { CSSProperties } from "react";

import logoUrl from "../assets/logo.svg";
import { AdminLoginButton } from "./AdminLoginButton";

const HEADER_LINKS = ["Docs", "Github"];

interface AdminHeaderProps {
  horizontalPadding: number;
}

const LINK_CLASS_NAME =
  "rounded-sm border border-white bg-transparent px-[52px] py-3 text-sm font-bold uppercase tracking-wide text-white transition-opacity hover:opacity-80";

export function AdminHeader({ horizontalPadding }: AdminHeaderProps) {
  const headerStyle: CSSProperties = {
    padding: `24px ${horizontalPadding}px`,
  };

  return (
    <header
      className="relative z-10 flex items-center justify-between bg-[#121212] text-white"
      style={headerStyle}
    >
      <div className="flex items-center gap-3">
        <img src={logoUrl} alt="Cycle Admin" className="h-10 w-auto" />
      </div>
      <div className="flex items-center gap-4">
        {HEADER_LINKS.map((label) => (
          <button key={label} type="button" className={LINK_CLASS_NAME}>
            {label}
          </button>
        ))}
        <AdminLoginButton variant="dark" />
      </div>
    </header>
  );
}
