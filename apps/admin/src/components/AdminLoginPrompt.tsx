import { useAccount } from "wagmi";

import { useAdminAuth } from "../hooks/useAdminAuth";
import { AdminLoginButton } from "./AdminLoginButton";

export function AdminLoginPrompt() {
  const { isConnected } = useAccount();
  const { isAuthenticated } = useAdminAuth();

  const description = isConnected
    ? "Sign the login message to unlock the admin dashboard."
    : "Connect your wallet to access the admin dashboard.";

  return (
    <div className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-[#121212]/10 bg-white p-8 text-center text-[#121212] shadow-[0_12px_30px_rgba(0,0,0,0.08)]">
        <h2 className="text-xl font-semibold tracking-tight text-[#121212]">
          Admin Login
        </h2>
        <p className="text-sm text-[#121212]/70">{description}</p>
        <AdminLoginButton showStatus variant="light" />
        {isAuthenticated && (
          <p className="text-xs text-[#121212]/60">
            You are logged in. Use the wallet modal to manage or disconnect.
          </p>
        )}
      </div>
    </div>
  );
}
