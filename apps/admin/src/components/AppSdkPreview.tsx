import { useMemo } from "react";
import { Deposit } from "cycle-unit";

import { useWalletConnectProjectId } from "../hooks/useWalletConnectProjectId";
import { resolveAdminApiBaseUrl } from "../lib/env";

interface AppSdkPreviewProps {
  appId?: string;
  refreshKey?: string;
}

export function AppSdkPreview({ appId, refreshKey }: AppSdkPreviewProps) {
  const walletConnectProjectId = useWalletConnectProjectId();
  const apiBaseUrl = useMemo(() => resolveAdminApiBaseUrl(), []);
  const normalizedAppId = appId?.trim() ?? "";

  // appId must be available before rendering the widget preview.
  if (!normalizedAppId) {
    return null;
  }

  const previewKey = `${normalizedAppId}-${refreshKey ?? "0"}`;

  return (
    <div key={previewKey} className="flex flex-col items-center">
      <Deposit
        rainbowKitAppName="Cycle Admin"
        walletConnectProjectId={walletConnectProjectId}
        appId={normalizedAppId}
        vaultChainId={11155111}
        vaultContract="0xB31D0B318e88cE2E1664c9522Ed9b09705200D7F"
        apiBaseUrl={apiBaseUrl}
      />
    </div>
  );
}
