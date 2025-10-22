import { useCallback, useMemo, useState } from "react";
import { useAccountModal, useConnectModal } from "@rainbow-me/rainbowkit";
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
  const { address, isConnected, status } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { openAccountModal } = useAccountModal();
  const {
    isAuthenticated,
    isLoggingIn,
    login,
    loginError,
    session,
  } = useAdminAuth();
  const [localError, setLocalError] = useState<string | null>(null);

  const handleClick = useCallback(async () => {
    setLocalError(null);

    try {
      if (!isConnected) {
        if (openConnectModal) {
          openConnectModal();
          return;
        }
        throw new Error(
          "Wallet modal is unavailable. Install a compatible wallet to continue."
        );
      }

      if (isAuthenticated) {
        if (openAccountModal) {
          openAccountModal();
          return;
        }
        setLocalError(
          "Account controls are unavailable. Try reconnecting your wallet."
        );
        return;
      }

      await login();
    } catch (error) {
      setLocalError(extractErrorMessage(error));
    }
  }, [isAuthenticated, isConnected, login, openAccountModal, openConnectModal]);

  const buttonLabel = useMemo(() => {
    if (!isConnected) {
      return status === "connecting" ? "Connecting..." : "Connect Wallet";
    }
    if (isLoggingIn) {
      return "Signing...";
    }
    if (isAuthenticated) {
      const walletLabel =
        session?.walletAddress ?? address ?? "Wallet Connected";
      return formatWalletAddress(walletLabel);
    }
    return "Login";
  }, [
    address,
    isAuthenticated,
    isConnected,
    isLoggingIn,
    session,
    status,
  ]);

  const disabled = status === "connecting" || isLoggingIn;
  const statusMessage = localError ?? loginError;
  const variantClass = VARIANT_CLASS_MAP[variant];

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        className={clsx(BASE_BUTTON_CLASS, variantClass, className)}
        onClick={handleClick}
        disabled={disabled}
        title={
          isAuthenticated
            ? "Manage your connected wallet."
            : undefined
        }
      >
        {buttonLabel}
      </button>
      {showStatus && statusMessage && (
        <p className="mt-2 text-xs font-medium text-red-500">{statusMessage}</p>
      )}
    </div>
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
