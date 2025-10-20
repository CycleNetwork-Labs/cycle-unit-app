import { useMemo, useState } from "react";
import { Deposit, Withdraw } from "cycle-unit";

export function App() {
  const [lastAction, setLastAction] = useState<string | null>(null);
  const walletConnectProjectId = useMemo(() => {
    const env = import.meta.env as Record<string, string | undefined>;
    return (
      env.VITE_WALLETCONNECT_PROJECT_ID ??
      env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ??
      env.WALLETCONNECT_PROJECT_ID ??
      undefined
    );
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#1e1e1e] p-6">
      <div className="flex w-full max-w-[450px] flex-col gap-8">
        <header className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            Cycle UI Playground
          </h1>
          <p className="text-sm text-white">
            Toggle between deposit and withdraw tabs to simulate a wallet
            interaction.
          </p>
        </header>

        <Deposit
          className="mx-auto w-full"
          rainbowKitAppName="Cycle UI Playground"
          walletConnectProjectId={walletConnectProjectId}
          tokenSymbol="ETH"
          onDeposit={(amount) => setLastAction(`Deposited ${amount} ETH`)}
          onWithdraw={(amount) => setLastAction(`Withdrew ${amount} ETH`)}
        />
        {/* 
        <Withdraw
          className="mx-auto w-full"
          rainbowKitAppName="Cycle UI Playground"
          walletConnectProjectId={walletConnectProjectId}
          tokenSymbol="USDC"
          onDeposit={(amount) => setLastAction(`Deposited ${amount} USDC`)}
          onWithdraw={(amount) => setLastAction(`Withdrew ${amount} USDC`)}
        /> */}
      </div>
    </div>
  );
}
