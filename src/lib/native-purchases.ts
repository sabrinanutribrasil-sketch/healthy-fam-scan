import { Capacitor } from "@capacitor/core";

export type NativePlan = "monthly" | "yearly";

const androidKey = (import.meta.env.VITE_REVENUECAT_ANDROID_KEY as string | undefined) || "goog_jANtOhsWoXsUmtGqtRXFRcxZKwI";

/** True when running inside the Android app; store rules require Google Play Billing there. */
export const isNativeAndroid = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
export const isNativeBillingConfigured = () => isNativeAndroid() && Boolean(androidKey);

/** Rejects if the store never answers, so the buy button cannot stay frozen. */
export function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

const STORE_UNAVAILABLE = "Não foi possível conectar à Google Play. Verifique sua internet e tente novamente em alguns minutos.";

let configuredFor: string | null = null;

async function ensureConfigured(userId: string) {
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  if (!androidKey) throw new Error("Compras pelo Google Play ainda não foram configuradas.");
  if (configuredFor === null) {
    await Purchases.configure({ apiKey: androidKey, appUserID: userId });
  } else if (configuredFor !== userId) {
    await Purchases.logIn({ appUserID: userId });
  }
  configuredFor = userId;
  return Purchases;
}

/** Buys the plan via Google Play; access is activated by the RevenueCat webhook writing to subscriptions. */
export async function purchaseNativePlan(userId: string, plan: NativePlan) {
  const Purchases = await withTimeout(ensureConfigured(userId), 15000, STORE_UNAVAILABLE);
  const { current } = await withTimeout(Purchases.getOfferings(), 15000, STORE_UNAVAILABLE);
  const pkg = plan === "monthly" ? current?.monthly : current?.annual;
  if (!pkg) throw new Error("Plano indisponível no Google Play no momento.");
  await Purchases.purchasePackage({ aPackage: pkg });
}

export async function restoreNativePurchases(userId: string) {
  const Purchases = await withTimeout(ensureConfigured(userId), 15000, STORE_UNAVAILABLE);
  await withTimeout(Purchases.restorePurchases(), 20000, STORE_UNAVAILABLE);
}
