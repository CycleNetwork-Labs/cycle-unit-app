import { defineChain } from "viem";

export const cycleSailboat = defineChain({
  id: 77677,
  name: "Cycle",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: {
      http: ["https://sailboat-rpc-mainnet.cyclenetwork.io"],
    },
    public: {
      http: ["https://sailboat-rpc-mainnet.cyclenetwork.io"],
    },
  },
  blockExplorers: {
    default: {
      name: "SailboatScan",
      url: "https://sailboat-scan-mainnet.cyclenetwork.io",
    },
  },
});

export const cycleFrigate = defineChain({
  id: 88688,
  name: "Cycle Frigate",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: {
      http: ["https://frigate-rpc-mainnet.cyclenetwork.io"],
    },
    public: {
      http: ["https://frigate-rpc-mainnet.cyclenetwork.io"],
    },
  },
});
