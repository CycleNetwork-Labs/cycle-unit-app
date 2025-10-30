import { Deposit } from "cycle-unit";

import { useWalletConnectProjectId } from "../hooks/useWalletConnectProjectId";
import {
  ADMIN_API_BASE_URL,
  VAULT_CHAIN_ID,
  VAULT_CONTRACT_ADDRESS,
} from "../constants/env";

interface AppSdkPreviewProps {
  appId?: string;
  refreshKey?: string;
}

export function AppSdkPreview({ appId, refreshKey }: AppSdkPreviewProps) {
  const walletConnectProjectId = useWalletConnectProjectId();
  const apiBaseUrl = ADMIN_API_BASE_URL;
  const normalizedAppId = appId?.trim() ?? "";

  // appId must be available before rendering the widget preview.
  if (!normalizedAppId) {
    return null;
  }

  const previewKey = `${normalizedAppId}-${refreshKey ?? "0"}`;

  return (
    <div key={previewKey} className="flex flex-col items-center">
      <Deposit
        walletConnectProjectId={walletConnectProjectId}
        appId={normalizedAppId}
        vaultChainId={VAULT_CHAIN_ID}
        vaultContract={VAULT_CONTRACT_ADDRESS}
        apiBaseUrl={apiBaseUrl}
        shouldProvideProviders={false}
      />
    </div>
  );
}
