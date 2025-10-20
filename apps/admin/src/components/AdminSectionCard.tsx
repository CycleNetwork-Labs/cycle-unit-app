import type { CSSProperties, ReactNode } from "react";

import { SECTION_SCROLL_MARGIN_TOP } from "../constants/layout";

interface AdminSectionCardProps {
  id: string;
  title: string;
  icon: string;
  minHeight: string;
  children: ReactNode;
}

export function AdminSectionCard({
  id,
  title,
  icon,
  minHeight,
  children,
}: AdminSectionCardProps) {
  const articleStyle: CSSProperties = {
    minHeight,
    scrollMarginTop: `${SECTION_SCROLL_MARGIN_TOP}px`,
  };

  return (
    <article
      id={id}
      data-section-id
      className="flex flex-col border border-[#efefef] bg-white px-10 pb-10 pt-20 shadow-[0_0_8.9px_0_rgba(0,0,0,0.2)]"
      style={articleStyle}
    >
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <img src={icon} alt="" width={24} height={24} aria-hidden />
          <h2 className="text-[20px] font-extrabold">{title}</h2>
        </div>
      </header>

      {children}
    </article>
  );
}
