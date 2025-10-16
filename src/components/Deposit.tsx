import * as React from 'react'

import {
  TransactionLayout,
  type DepositProps,
} from './TransactionLayout'

export function Deposit(props: DepositProps) {
  return <TransactionLayout defaultTab="deposit" {...props} />
}

