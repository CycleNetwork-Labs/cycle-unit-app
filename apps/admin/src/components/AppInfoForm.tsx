import type { SectionFormProps } from "../types/forms";

type AppInfoField = {
  label: string;
  name: string;
  type: "text" | "email" | "url";
  required?: boolean;
};

const APP_INFO_FIELDS: AppInfoField[] = [
  {
    label: "App ID",
    name: "appId",
    type: "text",
  },
  {
    label: "Organization Name",
    name: "organizationName",
    type: "text",
  },
  {
    label: "App Name",
    name: "appName",
    type: "text",
  },
  {
    label: "Company website (or link to account on X or LinkedIn)",
    name: "companyLink",
    type: "url",
    required: true,
  },
  {
    label: "Email",
    name: "email",
    type: "email",
    required: true,
  },
  {
    label: "Telegram",
    name: "telegram",
    type: "text",
  },
];

export function AppInfoForm({ onSubmit, formLabel }: SectionFormProps) {
  return (
    <form className="admin-form" onSubmit={onSubmit} data-form-label={formLabel}>
      {APP_INFO_FIELDS.map((field) => (
        <div key={field.name} className="admin-form-group">
          <label className="admin-form-label" htmlFor={field.name}>
            {field.label}
          </label>
          <input
            id={field.name}
            name={field.name}
            type={field.type}
            className="admin-form-control"
            required={field.required ?? false}
          />
        </div>
      ))}

      <button type="submit" className="admin-form-submit">
        Submit
      </button>
    </form>
  );
}
