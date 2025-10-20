import type { SupportedChain, TokenWithChains } from "./token";

export interface DepositAction {
  amount: string;
  token: TokenWithChains;
  chain: SupportedChain;
}

export interface WithdrawAction {
  amount: string;
  token: TokenWithChains;
  chain: SupportedChain;
}
