import { useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import clsx from "clsx";
import { useAccount } from "wagmi";

import { useAdminAuth } from "../hooks/useAdminAuth";
import { resolveErrorMessage } from "../lib/errors";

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

type WalletStatus = ReturnType<typeof useAccount>["status"];

type ButtonAction = "none" | "connect" | "login";

interface ButtonState {
  label: string;
  disabled: boolean;
  action: ButtonAction;
}

const CONNECT_MODAL_ERROR_MESSAGE =
  "Wallet modal is unavailable. Install a compatible wallet to continue.";
const GENERIC_ERROR_MESSAGE = "Something went wrong. Try again.";

function resolveButtonState(params: {
  ready: boolean;
  connected: boolean;
  status: WalletStatus;
  isLoggingIn: boolean;
}): ButtonState {
  const { ready, connected, status, isLoggingIn } = params;

  if (!ready) {
    return {
      label: "Loading…",
      disabled: true,
      action: "none",
    };
  }

  if (!connected) {
    const isConnecting =
      status === "connecting" || status === "reconnecting";
    return {
      label: isConnecting ? "Connecting..." : "Connect Wallet",
      disabled: isConnecting,
      action: "connect",
    };
  }

  if (isLoggingIn) {
    return {
      label: "Signing...",
      disabled: true,
      action: "none",
    };
  }

  return {
    label: "Login",
    disabled: false,
    action: "login",
  };
}

export function AdminLoginButton({
  className,
  showStatus = false,
  variant = "light",
}: AdminLoginButtonProps) {
  const { status } = useAccount();
  const { isAuthenticated, isLoggingIn, login, loginError } = useAdminAuth();
  const [localError, setLocalError] = useState<string | null>(null);

  if (isAuthenticated) {
    return null;
  }

  const statusMessage = localError ?? loginError;
  const variantClass = VARIANT_CLASS_MAP[variant];

  return (
    <ConnectButton.Custom>
      {({
        chain,
        openConnectModal,
        authenticationStatus,
        mounted,
        account,
      }) => {
        const ready = mounted && authenticationStatus !== "loading";
        const connected =
          ready &&
          account &&
          chain &&
          (!authenticationStatus || authenticationStatus === "authenticated");

        const buttonState = resolveButtonState({
          ready,
          connected,
          status,
          isLoggingIn,
        });

        const handleClick = async () => {
          if (buttonState.action === "none") {
            return;
          }

          setLocalError(null);

          if (buttonState.action === "connect") {
            if (openConnectModal) {
              openConnectModal();
            } else {
              setLocalError(CONNECT_MODAL_ERROR_MESSAGE);
            }
            return;
          }

          if (buttonState.action !== "login") {
            return;
          }

          if (isLoggingIn) {
            return;
          }

          try {
            await login();
          } catch (error) {
            setLocalError(
              resolveErrorMessage(error, GENERIC_ERROR_MESSAGE)
            );
          }
        };

        return (
          <div className="flex flex-col items-center">
            <button
              type="button"
              className={clsx(BASE_BUTTON_CLASS, variantClass, className)}
              onClick={handleClick}
              disabled={buttonState.disabled}
            >
              {buttonState.label}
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
