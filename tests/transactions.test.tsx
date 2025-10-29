import type { ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { Deposit, Withdraw } from "cycle-unit";

const TEST_API_BASE_URL = "https://example.com";

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

    if (url.includes("/v5/common/chains")) {
      return Promise.resolve(jsonResponse({ data: [] }));
    }
    if (url.includes("/v5/common/assets")) {
      return Promise.resolve(jsonResponse([]));
    }
    if (url.includes("/v5/mock/balance")) {
      return Promise.resolve(jsonResponse({ code: 0, data: [] }));
    }
    if (url.includes("/v5/mock/withdraw")) {
      return Promise.resolve(
        jsonResponse({ code: 0, message: "success", data: "PENDING" })
      );
    }
    return Promise.resolve(jsonResponse({ data: [] }));
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

vi.mock("wagmi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("wagmi")>();
  return {
    ...actual,
    WagmiProvider: ({ children }: { children: ReactNode }) => (
      <>{children}</>
    ),
    useAccount: () => ({
      address: undefined,
      status: "disconnected" as const,
      isConnected: false,
    }),
    useBalance: vi.fn(() => ({
      data: undefined,
      isLoading: false,
      isFetching: false,
      error: null,
    })),
  };
});

vi.mock("@rainbow-me/rainbowkit", () => {
  const React = require("react") as typeof import("react");

  return {
    __esModule: true,
    RainbowKitProvider: ({ children }: { children: React.ReactNode }) => (
      <>{children}</>
    ),
    lightTheme: () => ({}),
    getDefaultConfig: vi.fn(() => ({})),
    useConnectModal: () => ({
      openConnectModal: vi.fn(),
    }),
  };
});

vi.mock("@tanstack/react-query", () => {
  const React = require("react") as typeof import("react");

  class QueryClient {}

  const QueryClientProvider = ({
    children,
  }: {
    children: React.ReactNode;
  }) => <>{children}</>;

  return {
    __esModule: true,
    QueryClient,
    QueryClientProvider,
  };
});

describe("Deposit component", () => {
  test("renders deposit tab active by default and prompts for connection", async () => {
    await act(async () => {
      render(<Deposit tokenSymbol="USDC" apiBaseUrl={TEST_API_BASE_URL} />);
      await Promise.resolve();
    });

    const depositTab = screen.getByRole("tab", { name: /deposit/i });
    const withdrawTab = screen.getByRole("tab", { name: /withdraw/i });

    expect(depositTab).toHaveAttribute("aria-selected", "true");
    expect(withdrawTab).toHaveAttribute("aria-selected", "false");
    expect(
      screen.getByRole("button", { name: /connect wallet/i })
    ).toBeInTheDocument();
  });

  test("allows switching to withdraw tab", async () => {
    await act(async () => {
      render(<Deposit apiBaseUrl={TEST_API_BASE_URL} />);
      await Promise.resolve();
    });

    const withdrawTab = screen.getByRole("tab", { name: /withdraw/i });
    fireEvent.click(withdrawTab);

    expect(withdrawTab).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByLabelText(/amount/i, { selector: "input" })
    ).toBeInTheDocument();
  });
});

describe("Withdraw component", () => {
  test("renders withdraw tab active by default", async () => {
    await act(async () => {
      render(<Withdraw apiBaseUrl={TEST_API_BASE_URL} />);
      await Promise.resolve();
    });

    const depositTab = screen.getByRole("tab", { name: /deposit/i });
    const withdrawTab = screen.getByRole("tab", { name: /withdraw/i });

    expect(withdrawTab).toHaveAttribute("aria-selected", "true");
    expect(depositTab).toHaveAttribute("aria-selected", "false");
  });
});
