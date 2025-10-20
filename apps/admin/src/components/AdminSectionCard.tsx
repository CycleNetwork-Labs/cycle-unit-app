import type { ReactNode } from "react";
import { SECTION_SCROLL_MARGIN_TOP } from "../constants/layout";

type AdminSectionCardProps = {
  id: string;
  title: string;
  icon: string;
  minHeight: string;
  children: ReactNode;
};

export function AdminSectionCard({
  id,
  title,
  icon,
  minHeight,
  children,
}: AdminSectionCardProps) {
  return (
    <article
      id={id}
      data-section-id
      className="flex flex-col bg-white"
      style={{
        border: "1px solid #efefef",
        boxShadow: "0px 0px 8.9px 0px #00000033",
        minHeight,
        padding: "80px 40px 40px",
        scrollMarginTop: `${SECTION_SCROLL_MARGIN_TOP}px`,
      }}
    >
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <img
            src={icon}
            alt=""
            style={{ width: 24, height: 24 }}
            aria-hidden
          />
          <h2 className="text-[20px] font-extrabold">{title}</h2>
        </div>
      </header>

      {children}
    </article>
  );
}
