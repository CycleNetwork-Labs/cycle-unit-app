import { useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import clsx from "clsx";
import { useAccount } from "wagmi";

import { useAdminAuth } from "../hooks/useAdminAuth";
import { formatWalletAddress } from "../lib/address";

type LoginButtonVariant = "light" | "dark";

interface AdminLoginButtonProps {
  className?: string;
  showStatus?: boolean;
  variant?: LoginButtonVariant;
}

const BASE_BUTTON_CLASS =
  "rounded-sm border px-[52px] py-3 text-sm font-bold uppercase tracking-wide transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60";

const VARIANT_CLASS_MAP: Record<LoginButtonVariant, string> = {
  light: "border-[#121212] bg-white text-[#121212]",
  dark: "border-white bg-transparent text-white",
};

export function AdminLoginButton({
  className,
  showStatus = false,
  variant = "light",
}: AdminLoginButtonProps) {
  const { status } = useAccount();
  const {
    isAuthenticated,
    isLoggingIn,
    login,
    loginError,
    session,
  } = useAdminAuth();
  const [localError, setLocalError] = useState<string | null>(null);

  const statusMessage = localError ?? loginError;
  const variantClass = VARIANT_CLASS_MAP[variant];

  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openConnectModal,
        authenticationStatus,
        mounted,
      }) => {
        const ready =
          mounted && authenticationStatus !== "loading";
        const connected =
          ready &&
          account &&
          chain &&
          (!authenticationStatus || authenticationStatus === "authenticated");

        const walletLabel = session?.walletAddress ?? account?.address;

        let buttonLabel: string;
        if (!ready) {
          buttonLabel = "Loading…";
        } else if (!connected) {
          buttonLabel = status === "connecting" ? "Connecting..." : "Connect Wallet";
        } else if (isLoggingIn) {
          buttonLabel = "Signing...";
        } else if (isAuthenticated) {
          buttonLabel = formatWalletAddress(walletLabel ?? "Wallet Connected");
        } else {
          buttonLabel = "Login";
        }

        const disabled =
          !ready ||
          status === "connecting" ||
          isLoggingIn ||
          authenticationStatus === "loading";

        const handleClick = async () => {
          if (!ready) {
            return;
          }

          setLocalError(null);

          try {
            if (!connected) {
              if (openConnectModal) {
                openConnectModal();
                return;
              }
              throw new Error(
                "Wallet modal is unavailable. Install a compatible wallet to continue."
              );
            }

            if (!isAuthenticated) {
              await login();
              return;
            }

            if (openAccountModal) {
              openAccountModal();
              return;
            }

            setLocalError(
              "Account controls are unavailable. Try reconnecting your wallet."
            );
          } catch (error) {
            setLocalError(extractErrorMessage(error));
          }
        };

        return (
          <div className="flex flex-col items-center">
            <button
              type="button"
              className={clsx(BASE_BUTTON_CLASS, variantClass, className)}
              onClick={handleClick}
              disabled={disabled}
              title={
                connected && isAuthenticated
                  ? "Manage your connected wallet."
                  : undefined
              }
            >
              {buttonLabel}
            </button>
            {showStatus && statusMessage ? (
              <p className="mt-2 text-xs font-medium text-red-500">
                {statusMessage}
              </p>
            ) : null}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "Something went wrong. Try again.";
}
