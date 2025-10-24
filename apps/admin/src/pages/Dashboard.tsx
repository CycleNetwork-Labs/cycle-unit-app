import { useCallback, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import appDetailIconUrl from "../assets/app-detail.svg";
import appInfoIconUrl from "../assets/app-info.svg";
import appSdkIconUrl from "../assets/app-sdk.svg";
import { AdminNavigation } from "../components/AdminNavigation";
import { AdminLoginPrompt } from "../components/AdminLoginPrompt";
import { AdminSectionCard } from "../components/AdminSectionCard";
import { AppDetailForm } from "../components/AppDetailForm";
import { AppInfoForm } from "../components/AppInfoForm";
import { AppSdkSection } from "../components/AppSdkSection";
import { useAdminAuth } from "../hooks/useAdminAuth";
import { useScrollSpy } from "../hooks/useScrollSpy";
import { useAdminAppInfo } from "../hooks/useAdminAppInfo";
import { useAdminAppDetail } from "../hooks/useAdminAppDetail";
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

type SectionConfig = {
  id: string;
  title: string;
  icon: string;
};

const sections: SectionConfig[] = [
  {
    id: "app-info",
    title: "App Info",
    icon: appInfoIconUrl,
  },
  {
    id: "app-detail",
    title: "App Detail",
    icon: appDetailIconUrl,
  },
  {
    id: "app-sdk",
    title: "App SDK",
    icon: appSdkIconUrl,
  },
];

const SCROLL_ACTIVE_OFFSET = HEADER_HEIGHT + NAV_TOP_OFFSET;

export function Dashboard() {
  const { isAuthenticated } = useAdminAuth();
  const navigate = useNavigate();
  const {
    appInfo,
    isLoading: isAppInfoLoading,
    isIdle: isAppInfoIdle,
    error: appInfoError,
    isError: isAppInfoError,
    isMissingAppInfo,
    refetch: refetchAppInfo,
    updateAppInfo,
    isUpdating: isUpdatingAppInfo,
  } = useAdminAppInfo();

  const {
    detail,
    isLoading: isAppDetailLoading,
    isIdle: isAppDetailIdle,
    error: appDetailError,
    isError: isAppDetailError,
    refetch: refetchAppDetail,
    updateDetail: updateAppDetail,
    isUpdating: isUpdatingAppDetail,
  } = useAdminAppDetail();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (isAuthenticated && isMissingAppInfo) {
      navigate("/create-app", { replace: true });
    }
  }, [isAuthenticated, isMissingAppInfo, navigate]);

  const handleRetry = useCallback(() => {
    refetchAppInfo();
  }, [refetchAppInfo]);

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

  const appTokensSignature = useMemo(() => {
    if (!detail?.tokens || detail.tokens.length === 0) {
      return "none";
    }
    return detail.tokens
      .map((token) => `${token.id}:${token.display ? 1 : 0}`)
      .join("|");
  }, [detail?.tokens]);

  const handleNavClick = useCallback(
    (targetId: string) => {
      setActiveId(targetId);
      const targetSection = document.getElementById(targetId);
      targetSection?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [setActiveId],
  );

  if (!isAuthenticated) {
    return <AdminLoginPrompt />;
  }

  if (isMissingAppInfo) {
    return (
      <CenteredStatusPanel
        tone="info"
        title="Redirecting to create your first app…"
        description="We couldn’t find an existing app. Taking you to the setup flow."
      />
    );
  }

  if (
    ((isAppInfoLoading || isAppInfoIdle) && !appInfo) ||
    ((isAppDetailLoading || isAppDetailIdle) && !detail)
  ) {
    return <CenteredLoader />;
  }

  if (isAppInfoError) {
    return (
      <CenteredStatusPanel
        tone="error"
        title="Unable to load app info"
        description={
          extractErrorMessage(appInfoError) ??
          "Something went wrong while fetching the app info. Try again shortly."
        }
        action={
          <button
            type="button"
            className="rounded border border-[#121212]/20 px-4 py-2 text-sm font-semibold uppercase tracking-wide text-[#121212] transition hover:bg-[#121212]/5"
            onClick={handleRetry}
          >
            Retry
          </button>
        }
      />
    );
  }

  if (isAppDetailError) {
    return (
      <CenteredStatusPanel
        tone="error"
        title="Unable to load app detail"
        description={
          extractErrorMessage(appDetailError) ??
          "Something went wrong while fetching the app detail. Try again shortly."
        }
        action={
          <button
            type="button"
            className="rounded border border-[#121212]/20 px-4 py-2 text-sm font-semibold uppercase tracking-wide text-[#121212] transition hover:bg-[#121212]/5"
            onClick={refetchAppDetail}
          >
            Retry
          </button>
        }
      />
    );
  }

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
          if (section.id === "app-info") {
            return (
              <AdminSectionCard
                key={section.id}
                id={section.id}
                title={section.title}
                icon={section.icon}
                minHeight={SECTION_MIN_HEIGHT}
              >
                <AppInfoForm
                  info={appInfo ?? null}
                  isLoading={isAppInfoLoading}
                  isSubmitting={isUpdatingAppInfo}
                  onSubmit={updateAppInfo}
                />
              </AdminSectionCard>
            );
          }

          if (section.id === "app-detail") {
            return (
              <AdminSectionCard
                key={section.id}
                id={section.id}
                title={section.title}
                icon={section.icon}
                minHeight={SECTION_MIN_HEIGHT}
              >
                <AppDetailForm
                  detail={detail ?? null}
                  isLoading={isAppDetailLoading}
                  isSubmitting={isUpdatingAppDetail}
                  onSubmit={updateAppDetail}
                />
              </AdminSectionCard>
            );
          }

          if (section.id === "app-sdk") {
            return (
              <AdminSectionCard
                key={section.id}
                id={section.id}
                title={section.title}
                icon={section.icon}
                minHeight={SECTION_MIN_HEIGHT}
              >
                <AppSdkSection appId={appInfo?.appId} tokensSignature={appTokensSignature} />
              </AdminSectionCard>
            );
          }

          return null;
        })}
      </section>
    </main>
  );
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "Unknown error occurred.";
}

interface StatusPanelProps {
  title: string;
  description?: string;
  tone?: "info" | "error" | "success";
  isLoading?: boolean;
  action?: React.ReactNode;
}

function CenteredLoader() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <span
        role="status"
        aria-label="Loading"
        className="h-8 w-8 animate-spin rounded-full border-2 border-[#121212]/20 border-t-[#121212]"
      />
    </main>
  );
}

function CenteredStatusPanel(props: StatusPanelProps) {
  const { title, description, tone = "info", isLoading, action } = props;
  const toneStyles = {
    info: "border-[#121212]/10 bg-white text-[#121212]",
    success: "border-emerald-200 bg-white text-emerald-800",
    error: "border-red-200 bg-white text-red-700",
  } as const;

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div
        className={clsx(
          "flex w-full max-w-md flex-col items-center gap-4 rounded-xl border px-8 py-10 text-center shadow-[0_12px_30px_rgba(0,0,0,0.08)]",
          toneStyles[tone]
        )}
      >
        <h2 className="text-lg font-semibold">{title}</h2>
        {description ? (
          <p className="text-sm text-[#121212]/70">{description}</p>
        ) : null}
        {isLoading ? (
          <div className="mt-2 flex items-center gap-2">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#121212]/30 border-t-[#121212]" />
            <span className="text-xs font-medium text-[#121212]/60">
              Loading…
            </span>
          </div>
        ) : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
    </main>
  );
}
