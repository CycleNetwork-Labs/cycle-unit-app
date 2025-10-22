import { AppSdkPreview } from "./AppSdkPreview";

export function AppSdkSection() {
  return (
    <div className="flex flex-col items-center gap-8">
      <section className="w-full max-w-[720px] rounded-lg border border-[#121212]/10 bg-white px-6 py-5">
        <h3 className="text-base font-semibold text-[#121212]">
          Embed the Cycle Unit SDK
        </h3>
        <p className="mt-2 text-sm text-[#121212]/70">
          Install the SDK in your frontend and render the <code>Deposit</code> or{" "}
          <code>Withdraw</code> component to enable wallet connections, token switching,
          and the transaction flow. Both tabs remain available so your users can switch as needed.
          Update the token list and provide your WalletConnect
          project id before shipping to production.
        </p>
        <div className="mt-4 space-y-3 rounded-md border border-[#121212]/10 bg-[#f7f8f9] p-3 text-xs text-[#121212]/80">
          <pre className="overflow-x-auto text-[11px] leading-relaxed">
            <code>{`pnpm add cycle-unit

import { Deposit } from "cycle-unit";

<Deposit
  tokens={yourTokens}
  walletConnectProjectId={process.env.YOUR_PROJECT_ID}
/>`}</code>
          </pre>
        </div>
      </section>

      <AppSdkPreview />
    </div>
  );
}
