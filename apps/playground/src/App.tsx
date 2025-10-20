import { useState } from "react";

import { ActionLog } from "./components/ActionLog";
import { TransactionShowcase } from "./components/TransactionShowcase";
import { useWalletConnectProjectId } from "./hooks/useWalletConnectProjectId";

export function App() {
  const [lastAction, setLastAction] = useState<string | null>(null);
  const walletConnectProjectId = useWalletConnectProjectId();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#1e1e1e] p-6">
      <div className="flex w-full max-w-[450px] flex-col gap-8">
        <header className="space-y-2 text-center text-white">
          <h1 className="text-3xl font-semibold tracking-tight">Cycle Unit SDK</h1>
          <p className="text-sm text-white/70">
            Experiment with the transaction layout, wallet connections, and token selection flows.
          </p>
        </header>

        <TransactionShowcase
          walletConnectProjectId={walletConnectProjectId}
          onActionMessage={setLastAction}
        />

        <ActionLog message={lastAction} />
      </div>
    </div>
  );
}
