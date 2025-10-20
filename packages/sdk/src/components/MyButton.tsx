import type { ButtonHTMLAttributes } from 'react'

export interface MyButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  type: 'primary' | 'secondary'
}

export function MyButton({ type, ...props }: MyButtonProps) {
  return (
    <button className="my-button" {...props}>
      my button: type {type}
    </button>
  )
}
