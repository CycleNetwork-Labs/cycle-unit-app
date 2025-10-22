import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { Deposit, Withdraw } from "cycle-unit";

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

describe("Deposit component", () => {
  test("renders deposit tab active by default and prompts for connection", () => {
    render(<Deposit tokenSymbol="USDC" />);

    const depositTab = screen.getByRole("tab", { name: /deposit/i });
    const withdrawTab = screen.getByRole("tab", { name: /withdraw/i });

    expect(depositTab).toHaveAttribute("aria-selected", "true");
    expect(withdrawTab).toHaveAttribute("aria-selected", "false");
    expect(
      screen.getByRole("button", { name: /connect wallet/i })
    ).toBeInTheDocument();
  });

  test("allows switching to withdraw tab", () => {
    render(<Deposit />);

    const withdrawTab = screen.getByRole("tab", { name: /withdraw/i });
    fireEvent.click(withdrawTab);

    expect(withdrawTab).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByLabelText(/amount/i, { selector: "input" })
    ).toBeInTheDocument();
  });
});

describe("Withdraw component", () => {
  test("renders withdraw tab active by default", () => {
    render(<Withdraw />);

    const depositTab = screen.getByRole("tab", { name: /deposit/i });
    const withdrawTab = screen.getByRole("tab", { name: /withdraw/i });

    expect(withdrawTab).toHaveAttribute("aria-selected", "true");
    expect(depositTab).toHaveAttribute("aria-selected", "false");
  });
});
