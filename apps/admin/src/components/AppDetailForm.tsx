import type { ChangeEvent, FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";

import type {
  AdminAppDetail,
  AdminAppDetailToken,
  AdminAppDetailUpdateRequest,
} from "../types/app";
import { useToast } from "../context/ToastContext";
import { resolveErrorMessage } from "../lib/errors";

interface AppDetailFormProps {
  detail: AdminAppDetail | null;
  isLoading: boolean;
  isSubmitting: boolean;
  onSubmit: (payload: AdminAppDetailUpdateRequest) => Promise<unknown>;
}

const MIN_MANAGER_ROWS = 1;

export function AppDetailForm({
  detail,
  isLoading,
  isSubmitting,
  onSubmit,
}: AppDetailFormProps) {
  const { showToast } = useToast();
  const [managers, setManagers] = useState<string[]>(() =>
    createInitialManagers(detail?.managers)
  );
  const [managerErrors, setManagerErrors] = useState<Array<string | null>>(() =>
    createInitialManagers(detail?.managers).map((value) =>
      validateManagerAddress(value)
    )
  );
  const [selectedTokens, setSelectedTokens] = useState<number[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"success" | "error" | null>(null);

  useEffect(() => {
    const nextManagers = createInitialManagers(detail?.managers);
    setManagers(nextManagers);
    setManagerErrors(nextManagers.map((value) => validateManagerAddress(value)));
  }, [detail?.appId, detail?.managers]);

  useEffect(() => {
    if (!detail?.tokens) {
      setSelectedTokens([]);
      return;
    }
    setSelectedTokens(
      detail.tokens.filter((token) => token.display).map((token) => token.id)
    );
  }, [detail?.tokens]);

  useEffect(() => {
    if (isSubmitting) {
      setStatusMessage(null);
      setStatusTone(null);
    }
  }, [isSubmitting]);

  const handleManagerChange = (index: number) => (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const { value } = event.target;
    setManagers((previous) => {
      const next = [...previous];
      next[index] = value;
      return next;
    });
    setManagerErrors((previous) => {
      const next = [...previous];
      next[index] = validateManagerAddress(value);
      return next;
    });
    setStatusMessage(null);
    setStatusTone(null);
  };

  const handleAddManager = () => {
    setManagers((previous) => [...previous, ""]);
    setManagerErrors((previous) => [...previous, null]);
  };

  const handleRemoveManager = (index: number) => {
    setManagers((previous) => {
      if (previous.length <= MIN_MANAGER_ROWS) {
        return previous;
      }
      const next = previous.filter((_, position) => position !== index);
      setManagerErrors((errors) =>
        errors.filter((_, position) => position !== index)
      );
      return next;
    });
  };

  const handleToggleToken = (tokenId: number) => {
    setSelectedTokens((previous) => {
      if (previous.includes(tokenId)) {
        return previous.filter((id) => id !== tokenId);
      }
      return [...previous, tokenId];
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!detail?.appId) {
      setStatusTone("error");
      setStatusMessage("App detail is not available. Please try again later.");
      return;
    }

    const cleanedManagers = managers
      .map((value) => value.trim())
      .filter((value) => value.length > 0);

    const invalidIndexes = managers.reduce<number[]>(
      (accumulator, value, index) => {
        const message = validateManagerAddress(value);
        if (message) {
          accumulator.push(index);
        }
        return accumulator;
      },
      []
    );

    if (invalidIndexes.length > 0) {
      setManagerErrors((previous) => {
        const next = [...previous];
        invalidIndexes.forEach((index) => {
          next[index] = validateManagerAddress(managers[index]);
        });
        return next;
      });
      setStatusTone("error");
      setStatusMessage("Enter a valid EVM address for each asset manager.");
      return;
    }

    const payload: AdminAppDetailUpdateRequest = {
      appId: detail.appId,
      managers: cleanedManagers,
      tokens: selectedTokens,
    };

    try {
      await onSubmit(payload);
      setStatusTone(null);
      setStatusMessage(null);
      showToast({
        message: "App detail updated successfully.",
        tone: "success",
      });
    } catch (error) {
      setStatusTone("error");
      setStatusMessage(
        resolveErrorMessage(
          error,
          "Unable to update app detail. Please try again."
        )
      );
    }
  };

  const isFormDisabled = isLoading || !detail;
  const isSubmitDisabled = isSubmitting || isFormDisabled;

  const hasTokens = (detail?.tokens?.length ?? 0) > 0;

  const managerLabel = useMemo(() => {
    const count = managers.filter((value) => value.trim().length > 0).length;
    return `Asset Managers (${count})`;
  }, [managers]);

  return (
    <form className="admin-form mt-10" onSubmit={handleSubmit}>
      <fieldset
        className="space-y-6"
        disabled={isFormDisabled || isSubmitting}
        aria-busy={isSubmitting}
      >
        <div className="admin-form-group">
          <label className="admin-form-label" htmlFor="detail-app-id">
            App ID
          </label>
          <input
            id="detail-app-id"
            className="admin-form-control disabled:cursor-not-allowed disabled:bg-[#f5f5f5]"
            value={detail?.appId ?? ""}
            readOnly
            disabled
          />
        </div>

        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <label className="admin-form-label" htmlFor="manager-0">
              {managerLabel}
            </label>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#33fc00] bg-[#33fc00]/10 text-[#0b5a00] transition hover:bg-[#33fc00]/20 disabled:opacity-40"
              onClick={handleAddManager}
              disabled={isFormDisabled}
              aria-label="Add manager"
            >
              <AddIcon />
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {managers.map((manager, index) => (
              <div
                key={`manager-${index}`}
                className="flex items-start gap-3"
              >
                <div className="flex flex-1 flex-col gap-1">
                  <input
                    id={`manager-${index}`}
                    className={clsx(
                      "admin-form-control",
                      managerErrors[index] ? "border-red-400" : undefined
                    )}
                    placeholder="0x..."
                    value={manager}
                    onChange={handleManagerChange(index)}
                    style={{ width: 420 }}
                    aria-invalid={Boolean(managerErrors[index])}
                  />
                  {managerErrors[index] ? (
                    <p className="text-xs font-medium text-red-500">
                      {managerErrors[index]}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-red-300 bg-red-100 text-red-700 shadow-sm transition hover:bg-red-200 disabled:opacity-40"
                  onClick={() => handleRemoveManager(index)}
                  disabled={managers.length <= MIN_MANAGER_ROWS}
                  aria-label="Remove manager"
                >
                  <RemoveIcon />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <span className="admin-form-label">Supported Tokens</span>
          {hasTokens ? (
            <div className="flex flex-col gap-4">
              {detail?.tokens.map((token) => (
                <TokenToggleRow
                  key={token.id}
                  token={token}
                  isSelected={selectedTokens.includes(token.id)}
                  onToggle={() => handleToggleToken(token.id)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#121212]/70">
              No token configurations found for this app.
            </p>
          )}
        </section>
      </fieldset>

      {statusMessage && (
        <p
          className={clsx(
            "mt-4 text-sm font-medium",
            statusTone === "success" ? "text-emerald-600" : "text-red-500"
          )}
        >
          {statusMessage}
        </p>
      )}

      <div className="mt-6 flex items-center justify-end">
        <button
          type="submit"
          className="admin-form-submit"
          disabled={isSubmitDisabled}
        >
          {isSubmitting ? "Submitting..." : "Submit"}
        </button>
      </div>
    </form>
  );
}

function AddIcon() {
  return (
    <svg
      role="img"
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M9 4v10M4 9h10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RemoveIcon() {
  return (
    <svg
      role="img"
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M5 5l8 8M13 5l-8 8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TokenToggleRow({
  token,
  isSelected,
  onToggle,
}: {
  token: AdminAppDetailToken;
  isSelected: boolean;
  onToggle: () => void;
}) {
  const tokenLabelId = `token-${token.id}-label`;

  return (
    <div
      className={clsx(
        "flex w-[600px] items-center justify-between gap-6 rounded-lg border px-5 py-4 transition",
        isSelected
          ? "border-[#33fc00]/70 bg-[#33fc00]/10"
          : "border-[#efefef] bg-white hover:border-[#dcdcdc]"
      )}
    >
      <div className="flex flex-1 items-center gap-4">
        <input
          id={`token-${token.id}`}
          type="checkbox"
          checked={isSelected}
          onChange={onToggle}
          aria-labelledby={tokenLabelId}
          className="h-5 w-5 rounded border-[#dcdcdc] text-[#33fc00] focus:ring-[#33fc00]"
        />
        {token.icon ? (
          <img
            src={token.icon}
            alt={`${token.symbol} icon`}
            className="h-10 w-10 rounded-full bg-white object-contain"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#efefef] text-sm font-semibold uppercase text-[#121212]">
            {token.symbol.slice(0, 2)}
          </div>
        )}
        <div id={tokenLabelId} className="flex flex-col gap-1">
          <span className="text-base font-semibold uppercase text-[#121212]">
            {token.symbol}
          </span>
        </div>
      </div>
      <div className="grid flex-none grid-cols-2 gap-x-[24px] gap-y-[24px]">
        {token.chains.map((chain) => (
          <div
            key={`${token.id}-chain-${chain.id}`}
            className="flex items-center gap-2"
          >
            <input
              type="checkbox"
              checked
              readOnly
              disabled
              className="h-4 w-4 rounded border-[#dcdcdc] text-[#33fc00]"
            />
            <span className="text-xs font-medium uppercase tracking-wide text-[#121212]">
              {chain.symbol || chain.id}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function createInitialManagers(initialManagers: string[] | undefined): string[] {
  if (initialManagers && initialManagers.length > 0) {
    return [...initialManagers];
  }
  return Array.from({ length: MIN_MANAGER_ROWS }, () => "");
}

function validateManagerAddress(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (isValidEvmAddress(trimmed)) {
    return null;
  }
  return "Enter a valid EVM address (0x followed by 40 hex characters).";
}

function isValidEvmAddress(value: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}
