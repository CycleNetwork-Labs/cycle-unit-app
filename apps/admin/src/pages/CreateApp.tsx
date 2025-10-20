import { useCallback } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import logoFadedBgUrl from "../assets/logo-faded-bg.svg";
import { HEADER_HEIGHT } from "../constants/layout";

export function CreateApp() {
  const navigate = useNavigate();

  const handleSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    console.info("[admin] Create App form submitted", data);
  }, []);

  const handleCancel = useCallback(() => {
    navigate(-1);
  }, [navigate]);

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
              htmlFor="organizationName"
            >
              Enter your organization name
              <span className="ml-1 text-red-500">*</span>
            </label>
            <input
              id="organizationName"
              name="organizationName"
              type="text"
              required
              className="h-12 rounded border border-transparent bg-[#efefef] px-4 text-base font-normal text-[#121212] outline-none transition focus:border-[#33fc00] focus:shadow-[0_0_0_2px_rgba(51,252,0,0.2)]"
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
              className="h-12 rounded border border-transparent bg-[#efefef] px-4 text-base font-normal text-[#121212] outline-none transition focus:border-[#33fc00] focus:shadow-[0_0_0_2px_rgba(51,252,0,0.2)]"
            />
          </div>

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
              className="flex-1 rounded bg-gradient-to-r from-[#33fc00] to-[#dbee04] px-6 py-3 text-sm font-semibold text-[#121212] shadow-none transition hover:opacity-90"
            >
              Confirm
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
