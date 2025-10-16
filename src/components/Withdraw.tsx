import * as React from 'react'

import {
  TransactionLayout,
  type WithdrawProps,
} from './TransactionLayout'

export function Withdraw(props: WithdrawProps) {
  return <TransactionLayout defaultTab="withdraw" {...props} />
}

