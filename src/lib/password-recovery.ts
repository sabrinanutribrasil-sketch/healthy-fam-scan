export const PUBLIC_PASSWORD_RESET_URL = "https://nutricasascan.app/reset-password";

export function passwordResetUrl(origin: string, native: boolean): string {
  return native ? PUBLIC_PASSWORD_RESET_URL : `${origin}/reset-password`;
}

export function recoveryLinkState(href: string): "recovery" | "error" | "missing" {
  const url = new URL(href);
  const hash = new URLSearchParams(url.hash.slice(1));
  if (hash.has("error") || hash.has("error_code") || url.searchParams.has("error") || url.searchParams.has("error_code")) return "error";
  if (hash.get("type") === "recovery" || url.searchParams.has("code")) return "recovery";
  return "missing";
}