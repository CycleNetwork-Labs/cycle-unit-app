import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import logoFadedBgUrl from "../assets/logo-faded-bg.svg";
import { AdminLoginPrompt } from "../components/AdminLoginPrompt";
import { HEADER_HEIGHT } from "../constants/layout";
import { resolveAdminApiBaseUrl } from "../lib/env";
import { useAdminAuth } from "../hooks/useAdminAuth";
import { useAdminAppInfo } from "../hooks/useAdminAppInfo";
import { createAdminApp } from "../lib/adminApi";

export function CreateApp() {
  const { isAuthenticated, session } = useAdminAuth();
  const navigate = useNavigate();
  const { appInfo, isLoading: isInfoLoading } = useAdminAppInfo({
    enabled: true,
  });
  const apiBaseUrl = useMemo(() => resolveAdminApiBaseUrl(), []);

  const [formValues, setFormValues] = useState({
    organisation: "",
    appName: "",
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"success" | "error" | null>(
    null
  );

  const createAppMutation = useMutation({
    mutationFn: async (payload: { organisation: string; appName: string }) => {
      const response = await createAdminApp({
        data: {
          organisation: payload.organisation,
          app_name: payload.appName,
        },
        token: session?.jwt ?? undefined,
        baseUrl: apiBaseUrl,
      });
      if (response.code !== 0) {
        throw new Error(response.message || "Failed to create app.");
      }
      return response;
    },
    onSuccess() {
      setStatusTone("success");
      setStatusMessage("App created successfully. Redirecting...");
      setTimeout(() => {
        navigate("/", { replace: true });
      }, 1200);
    },
    onError(error) {
      setStatusTone("error");
      setStatusMessage(extractErrorMessage(error));
    },
  });

  const handleChange = useCallback(
    (field: "organisation" | "appName") =>
      (event: ChangeEvent<HTMLInputElement>) => {
        const { value } = event.target;
        setFormValues((previous) => ({
          ...previous,
          [field]: value,
        }));
        if (statusMessage) {
          setStatusMessage(null);
          setStatusTone(null);
        }
      },
    [statusMessage]
  );

  const isFormValid = useMemo(() => {
    return formValues.organisation.trim().length > 0;
  }, [formValues.organisation]);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const organisation = formValues.organisation.trim();
      const appName = formValues.appName.trim();

      if (!organisation) {
        setStatusTone("error");
        setStatusMessage("Organisation name is required.");
        return;
      }

      await createAppMutation.mutateAsync({
        organisation,
        appName,
      });
    },
    [createAppMutation, formValues.appName, formValues.organisation]
  );

  const handleCancel = useCallback(() => {
    navigate(-1);
  }, [navigate]);

  const isSubmitting = createAppMutation.isPending;

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) {
    return <AdminLoginPrompt />;
  }

  if (isInfoLoading) {
    return (
      <main
        className="relative flex flex-1 items-center justify-center bg-white px-6 py-12 lg:px-24"
        style={{ minHeight: `calc(100vh - ${HEADER_HEIGHT}px)` }}
      >
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-[#121212]/10 bg-white px-8 py-10 text-center shadow-[0_12px_30px_rgba(0,0,0,0.08)]">
          <span className="text-lg font-semibold text-[#121212]">
            Checking for an existing app…
          </span>
          <p className="text-sm text-[#121212]/70">
            Please hold on while we confirm your account status.
          </p>
        </div>
      </main>
    );
  }

  if (appInfo) {
    navigate("/", { replace: true });
    return null;
  }

  return (
    <main
      className="relative flex flex-1 items-center justify-center bg-white px-6 py-12 lg:px-24"
      style={{ minHeight: `calc(100vh - ${HEADER_HEIGHT}px)` }}
    >
      <img
        src={logoFadedBgUrl}
        alt=""
        className="pointer-events-none absolute left-1/2 top-1/2 max-w-[95%] -translate-x-1/2 -translate-y-1/2 opacity-60"
      />

      <div className="relative flex w-full max-w-[438px] flex-col rounded border border-[#efefef] bg-white px-7 py-6 shadow-[0_0_8.9px_0_rgba(0,0,0,0.2)]">
        <h1 className="text-[20px] font-bold text-[#121212] text-center">
          Create An APP
        </h1>

        <form
          className="mt-6 flex flex-col gap-6"
          onSubmit={handleSubmit}
          data-form-label="Create App"
        >
          <div className="flex flex-col gap-2">
            <label
              className="text-base font-semibold text-[#121212]"
              htmlFor="organisation"
            >
              Enter your organization name
              <span className="ml-1 text-red-500">*</span>
            </label>
            <input
              id="organisation"
              name="organisation"
              type="text"
              required
              value={formValues.organisation}
              onChange={handleChange("organisation")}
              className="h-12 rounded border border-transparent bg-[#efefef] px-4 text-base font-normal text-[#121212] outline-none transition focus:border-[#33fc00] focus:shadow-[0_0_0_2px_rgba(51,252,0,0.2)]"
              placeholder="Acme Labs"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              className="text-base font-semibold text-[#121212]"
              htmlFor="appName"
            >
              Enter your App name. This will be displayed to users
            </label>
            <input
              id="appName"
              name="appName"
              type="text"
              value={formValues.appName}
              onChange={handleChange("appName")}
              className="h-12 rounded border border-transparent bg-[#efefef] px-4 text-base font-normal text-[#121212] outline-none transition focus:border-[#33fc00] focus:shadow-[0_0_0_2px_rgba(51,252,0,0.2)]"
              placeholder="Cycle Manager"
            />
          </div>

          {statusMessage && (
            <p
              className={
                statusTone === "success"
                  ? "text-sm font-medium text-emerald-600"
                  : "text-sm font-medium text-red-500"
              }
            >
              {statusMessage}
            </p>
          )}

          <div className="mt-10 flex w-full gap-6">
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 rounded border border-transparent bg-[#dadada] px-6 py-3 text-sm font-semibold text-[#121212] transition hover:bg-[#c7c7c7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded bg-gradient-to-r from-[#33fc00] to-[#dbee04] px-6 py-3 text-sm font-semibold text-[#121212] shadow-none transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={!isFormValid || isSubmitting}
            >
              {isSubmitting ? "Creating..." : "Confirm"}
            </button>
          </div>
        </form>
      </div>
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
  return "Unable to create app. Please try again.";
}
