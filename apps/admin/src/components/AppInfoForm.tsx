import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import type {
  AdminAppInfo,
  AdminAppUpdateRequest,
} from "../types/app";
import { useToast } from "../context/ToastContext";

interface AppInfoFormProps {
  info: AdminAppInfo | null;
  isLoading: boolean;
  isSubmitting: boolean;
  onSubmit: (payload: AdminAppUpdateRequest) => Promise<unknown>;
}

type EditableField = keyof AdminAppUpdateRequest;

const EDITABLE_FIELD_LABELS: Record<EditableField, string> = {
  website: "Company website (or link to account on X or LinkedIn)",
  email: "Email",
  telegram: "Telegram",
};

const REQUIRED_FIELDS: EditableField[] = ["website", "email"];

export function AppInfoForm({
  info,
  isLoading,
  isSubmitting,
  onSubmit,
}: AppInfoFormProps) {
  const { showToast } = useToast();
  const [formValues, setFormValues] = useState<AdminAppUpdateRequest>({
    website: "",
    email: "",
    telegram: "",
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"success" | "error" | null>(
    null
  );

  useEffect(() => {
    if (!info) {
      return;
    }
    setFormValues({
      website: info.website ?? "",
      email: info.email ?? "",
      telegram: info.telegram ?? "",
    });
    setStatusMessage(null);
    setStatusTone(null);
  }, [info?.appId, info?.website, info?.email, info?.telegram]);

  const readOnlyFields = useMemo(
    () => [
      {
        label: "App ID",
        name: "appId",
        value: info?.appId ?? "",
      },
      {
        label: "Organization Name",
        name: "organisation",
        value: info?.organisation ?? "",
      },
      {
        label: "App Name",
        name: "appName",
        value: info?.appName ?? "",
      },
    ],
    [info?.appId, info?.appName, info?.organisation]
  );

  const handleChange = (field: EditableField) => (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const { value } = event.target;
    setFormValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!info) {
      setStatusTone("error");
      setStatusMessage("App information is not available. Please try again later.");
      return;
    }
    setStatusTone(null);
    setStatusMessage(null);

    try {
      await onSubmit(formValues);
      setStatusTone(null);
      setStatusMessage(null);
      showToast({
        message: "App info updated successfully.",
        tone: "success",
      });
    } catch (error) {
      setStatusTone("error");
      setStatusMessage(extractErrorMessage(error));
    }
  };

  const isSubmitDisabled = isSubmitting || isLoading || info === null;

  return (
    <form className="admin-form mt-10" onSubmit={handleSubmit}>
      <fieldset
        className="space-y-4"
        disabled={isLoading || isSubmitting || !info}
        aria-busy={isLoading || isSubmitting}
      >
        {readOnlyFields.map((field) => (
          <div key={field.name} className="admin-form-group">
            <label className="admin-form-label" htmlFor={field.name}>
              {field.label}
            </label>
            <input
              id={field.name}
              name={field.name}
              className="admin-form-control disabled:cursor-not-allowed disabled:bg-[#f5f5f5]"
              value={field.value}
              disabled
              readOnly
            />
          </div>
        ))}

        {(Object.keys(EDITABLE_FIELD_LABELS) as EditableField[]).map((field) => (
          <div key={field} className="admin-form-group">
            <label className="admin-form-label" htmlFor={field}>
              {EDITABLE_FIELD_LABELS[field]}
            </label>
            <input
              id={field}
              name={field}
              type={field === "email" ? "email" : field === "website" ? "url" : "text"}
              className="admin-form-control"
              required={REQUIRED_FIELDS.includes(field)}
              value={formValues[field]}
              onChange={handleChange(field)}
            />
          </div>
        ))}
      </fieldset>

      {statusMessage && (
        <p
          className={
            statusTone === "success"
              ? "mt-4 text-sm font-medium text-emerald-600"
              : "mt-4 text-sm font-medium text-red-500"
          }
        >
          {statusMessage}
        </p>
      )}

      <div className="mt-6 flex items-center justify-end">
        <button
          type="submit"
          className="admin-form-submit"
          disabled={isSubmitDisabled}
        >
          {isSubmitting ? "Submitting..." : "Submit"}
        </button>
      </div>
    </form>
  );
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "Unable to update app info. Please try again.";
}
