interface ActionLogProps {
  message: string | null;
}

export function ActionLog({ message }: ActionLogProps) {
  if (!message) {
    return null;
  }

  return (
    <div className="rounded border border-[#33fc00]/40 bg-[#121212] px-4 py-3 text-sm text-white shadow-[0_0_0_1px_rgba(51,252,0,0.2)]">
      <span className="font-semibold text-[#33fc00]">Last action:</span>{" "}
      <span>{message}</span>
    </div>
  );
}
