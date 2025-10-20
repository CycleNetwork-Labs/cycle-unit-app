import { TransactionLayout } from "./TransactionLayout";
import type { DepositProps } from "../types/components/transaction-layout";

export function Deposit(props: DepositProps) {
  return <TransactionLayout defaultTab="deposit" {...props} />;
}
