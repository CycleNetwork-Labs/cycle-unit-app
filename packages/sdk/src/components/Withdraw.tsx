import { TransactionLayout } from "./TransactionLayout";
import type { WithdrawProps } from "../types/components/transaction-layout";

export function Withdraw(props: WithdrawProps) {
  return <TransactionLayout defaultTab="withdraw" {...props} />;
}
