import type { FormEvent } from "react";

export interface SectionFormProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  formLabel: string;
}
