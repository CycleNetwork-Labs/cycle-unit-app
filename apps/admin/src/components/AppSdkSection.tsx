import { AppSdkPreview } from "./AppSdkPreview";

interface AppSdkSectionProps {
  appId?: string;
  tokensSignature?: string;
}

export function AppSdkSection({ appId, tokensSignature }: AppSdkSectionProps) {
  return (
    <div className="flex flex-col items-center gap-8">
      <AppSdkPreview appId={appId} refreshKey={tokensSignature} />

      <section className="w-full max-w-[720px] rounded-lg border border-[#121212]/10 bg-white px-6 py-5">
        <h3 className="text-lg font-semibold text-[#121212]">
          Embed the Cycle Unit SDK
        </h3>
        <div className="mt-4 space-y-5 text-base text-[#121212]/70">
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wide text-[#121212]/60">
              1. Link the workspace package
            </h4>
            <p className="mt-2">
              Create or open an app under <code>apps/</code> and add{" "}
              <code>"cycle-unit": "workspace:*"</code> to its{" "}
              <code>package.json</code>. Keeping everything inside the monorepo
              lets pnpm link the SDK without publishing to npm.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wide text-[#121212]/60">
              2. Run the SDK watcher
            </h4>
            <p className="mt-2">
              Keep <code>pnpm --filter cycle-unit dev</code> running (or use{" "}
              <code>pnpm dev:all</code>) so changes in{" "}
              <code>packages/sdk/</code> rebuild automatically and flow into your
              local apps.
            </p>
          </div>
          <p className="text-sm text-[#121212]/60">
            Integration details for importing the SDK components live in the
            project README. Follow that guide when wiring <code>Deposit</code>{" "}
            and <code>Withdraw</code> into your own surface.
          </p>
        </div>
      </section>
    </div>
  );
}
