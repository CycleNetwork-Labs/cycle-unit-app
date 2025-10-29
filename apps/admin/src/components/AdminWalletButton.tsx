import clsx from "clsx";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

import { useAdminAuth } from "../hooks/useAdminAuth";
import { formatWalletAddress } from "../lib/address";

const BASE_BUTTON_CLASS =
  "rounded-sm border border-white bg-transparent px-[52px] py-3 text-sm font-bold uppercase tracking-wide text-white transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60";

interface AdminWalletButtonProps {
  className?: string;
}

export function AdminWalletButton({ className }: AdminWalletButtonProps) {
  const { session, isAuthenticated } = useAdminAuth();
  const { address } = useAccount();

  return (
    <ConnectButton.Custom>
      {({
        account,
        authenticationStatus,
        chain,
        mounted,
        openAccountModal,
      }) => {
        const ready = mounted && authenticationStatus !== "loading";
        if (!ready || !isAuthenticated) {
          return null;
        }

        const walletAddress =
          session?.walletAddress ?? account?.address ?? address;
        if (!walletAddress) {
          return null;
        }

        const label = formatWalletAddress(walletAddress);
        const isModalAvailable = typeof openAccountModal === "function";

        const handleClick = () => {
          if (!isModalAvailable) {
            return;
          }
          openAccountModal();
        };

        return (
          <button
            type="button"
            className={clsx(BASE_BUTTON_CLASS, className)}
            onClick={handleClick}
            // Allow opening the wallet modal even if the current chain
            // is unsupported or temporarily unavailable. This mirrors
            // RainbowKit's default behavior and keeps UX consistent with
            // the Deposit widget.
            disabled={!isModalAvailable}
            title="Manage your connected wallet."
          >
            {label}
          </button>
        );
      }}
    </ConnectButton.Custom>
  );
}
