import type { DepositAction, WithdrawAction } from "cycle-unit";

export function formatDepositAction(action: DepositAction): string {
  return `Deposited ${action.amount} ${action.token.label} on ${action.chain.name}`;
}

export function formatWithdrawAction(action: WithdrawAction): string {
  return `Withdrew ${action.amount} ${action.token.label} on ${action.chain.name}`;
}
