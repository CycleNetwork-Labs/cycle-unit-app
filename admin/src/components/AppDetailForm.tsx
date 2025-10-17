import type { SectionFormProps } from "./types";
import { ChainSelect, type ChainOption } from "./ChainSelect";
import arbitrumIconUrl from "../../../src/img/chains/arbitrum.svg";
import baseIconUrl from "../../../src/img/chains/base.svg";
import ethereumIconUrl from "../../../src/img/chains/ethereum.svg";
import optimismIconUrl from "../../../src/img/chains/optimism.svg";
import polygonIconUrl from "../../../src/img/chains/polygon.svg";
import ethIconUrl from "../../../src/img/tokens/eth.svg";
import usdcIconUrl from "../../../src/img/tokens/usdc.svg";
import usdtIconUrl from "../../../src/img/tokens/usdt.svg";

const CHAINS: ChainOption[] = [
  {
    id: "ethereum",
    label: "Ethereum Mainnet",
    tokenSymbol: "ETH",
    icon: ethereumIconUrl,
  },
  {
    id: "arbitrum",
    label: "Arbitrum One",
    tokenSymbol: "ARB",
    icon: arbitrumIconUrl,
  },
  {
    id: "polygon",
    label: "Polygon PoS",
    tokenSymbol: "POL",
    icon: polygonIconUrl,
  },
  {
    id: "base",
    label: "Base",
    tokenSymbol: "BASE",
    icon: baseIconUrl,
  },
  {
    id: "optimism",
    label: "Optimism",
    tokenSymbol: "OP",
    icon: optimismIconUrl,
  },
];

type AssetManagerField = {
  label: string;
  name: string;
  type: "text" | "email";
};

const ASSET_MANAGER_FIELDS: AssetManagerField[] = [
  {
    label: "Manager Name",
    name: "managerName",
    type: "text",
  },
  {
    label: "Manager Wallet",
    name: "managerWallet",
    type: "text",
  },
  {
    label: "Contact Email",
    name: "managerEmail",
    type: "email",
  },
];

type TokenConfig = {
  id: string;
  symbol: string;
  icon: string;
};

const TOKENS: TokenConfig[] = [
  { id: "eth", symbol: "ETH", icon: ethIconUrl },
  { id: "usdc", symbol: "USDC", icon: usdcIconUrl },
  { id: "usdt", symbol: "USDT", icon: usdtIconUrl },
];

export function AppDetailForm({ onSubmit, formLabel }: SectionFormProps) {
  return (
    <form
      className="admin-form"
      onSubmit={onSubmit}
      data-form-label={formLabel}
    >
      <section className="flex flex-col gap-4">
        <div className="admin-form-group">
          <label className="admin-form-label" htmlFor="configuredChain">
            Chain Select
          </label>
          <ChainSelect
            name="configuredChain"
            chains={CHAINS}
            defaultValue={CHAINS[0]?.id}
          />
        </div>
      </section>

      <section className="mt-8 flex flex-col gap-5">
        <div className="admin-form-group">
          <label className="admin-form-label">Assets Managers</label>
          <input className="admin-form-control" />
          <input className="admin-form-control" />
          <input className="admin-form-control" />
        </div>
      </section>

      <section className="mt-8 flex flex-col gap-5">
        <div className="admin-form-group" style={{ width: "500px" }}>
          <span className="admin-form-label">Assets Config</span>
          <div className="flex flex-col gap-3">
            {TOKENS.map((token) => (
              <div
                key={token.id}
                className="flex h-20 w-full items-center justify-between border border-[#efefef] bg-white p-6"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={token.icon}
                    alt={`${token.symbol} token`}
                    className="h-8 w-8"
                  />
                  <span className="text-base font-semibold text-[#121212]">
                    {token.symbol}
                  </span>
                </div>

                <div className="flex gap-3">
                  {CHAINS.map((chain) => {
                    const checkboxId = `${token.id}-${chain.id}`;
                    return (
                      <div key={checkboxId} className="flex items-center gap-2">
                        <input
                          id={checkboxId}
                          name={`assetConfig-${token.id}-${chain.id}`}
                          type="checkbox"
                          value={chain.id}
                          className="h-4 w-4 rounded border-[#dcdcdc] text-[#33fc00] focus:ring-[#33fc00]"
                        />
                        <label
                          htmlFor={checkboxId}
                          className="text-sm font-medium uppercase tracking-wide text-[#121212]"
                        >
                          {chain.tokenSymbol}
                        </label>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <button type="submit" className="admin-form-submit">
        Submit
      </button>
    </form>
  );
}
