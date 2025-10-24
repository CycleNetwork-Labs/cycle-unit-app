/**
 * Global centered loading component
 */
export function CenteredLoader() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <span
        role="status"
        aria-label="Loading"
        className="h-8 w-8 animate-spin rounded-full border-2 border-[#121212]/20 border-t-[#121212]"
      />
    </main>
  );
}
