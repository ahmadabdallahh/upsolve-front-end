// The password itself lives in React state (see step-up-provider.tsx). This
// module only holds a short-lived bridge to the mounted provider so API helpers
// keep their signatures and the value dies with unmount/logout/account switch.
type Binding = { get: () => string; clear: () => void };

let binding: Binding | null = null;

export function bindStepUpPassword(get: () => string, clear: () => void): () => void {
  const next: Binding = { get, clear };
  binding = next;
  return () => {
    if (binding === next) binding = null;
  };
}

export function getAdminStepUpPassword(): string {
  // Keep the exact value; silently trimming would corrupt passwords with spaces.
  return binding?.get() ?? "";
}

export function adminStepUpBody(): { password?: string } {
  const password = getAdminStepUpPassword();
  return password ? { password } : {};
}

export function stepUpHeaders(): Record<string, string> {
  const password = getAdminStepUpPassword();
  return password ? { "X-Step-Up-Password": password } : {};
}

/** Called when a step-up mutation fails so the secret is not reused. */
export function clearStepUpPassword(): void {
  binding?.clear();
}
