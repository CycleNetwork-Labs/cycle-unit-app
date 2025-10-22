import { AppSdkPreview } from "./AppSdkPreview";

interface AppSdkSectionProps {
  appId?: string;
  tokensSignature?: string;
}

export function AppSdkSection({ appId, tokensSignature }: AppSdkSectionProps) {
  return (
    <div className="flex flex-col items-center gap-8">
      <section className="w-full max-w-[720px] rounded-lg border border-[#121212]/10 bg-white px-6 py-5">
        <h3 className="text-lg font-semibold text-[#121212]">
          Embed the Cycle Unit SDK
        </h3>
        <p className="mt-3 text-base text-[#121212]/70">
          Install the SDK in your frontend and render the <code>Deposit</code> or{" "}
          <code>Withdraw</code> component to enable wallet connections, token switching,
          and the transaction flow. Pass your application id via the <code>appId</code> prop so the
          widget can fetch supported tokens and chains directly from the Cycle API. Update the token list or
          provide overrides only if you need custom behaviour.
        </p>
        <div className="mt-5 space-y-3 rounded-md border border-[#121212]/10 bg-[#f7f8f9] p-4 text-sm text-[#121212]/80">
          <pre className="overflow-x-auto text-xs leading-relaxed">
            <code>{`pnpm add cycle-unit

import { Deposit } from "cycle-unit";

<Deposit
  appId={yourAppId}
  walletConnectProjectId={process.env.YOUR_PROJECT_ID}
/>`}</code>
          </pre>
        </div>
      </section>

      <AppSdkPreview appId={appId} refreshKey={tokensSignature} />
    </div>
  );
}
