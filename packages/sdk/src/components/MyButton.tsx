import type { ButtonHTMLAttributes } from "react";

export interface MyButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  type: "primary" | "secondary";
}

export function MyButton({ type, ...props }: MyButtonProps) {
  return (
    <button className="my-button" {...props}>
      my button: type {type}
    </button>
  );
}
