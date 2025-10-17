import type { FormEvent } from "react";

export type SectionFormProps = {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  formLabel: string;
};
