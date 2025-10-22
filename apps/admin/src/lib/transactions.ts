import type { DepositAction } from "cycle-unit";

export function formatDepositAction(action: DepositAction): string {
  return `Deposited ${action.amount} ${action.token.label} on ${action.chain.name}`;
}
