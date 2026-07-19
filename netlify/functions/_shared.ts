import { getUser } from "@netlify/identity";

export const PRODUCTS = {
  "rank-vip": { name: "VIP", category: "Rank", price: 99 },
  "rank-titian": { name: "TITIAN", category: "Rank", price: 299 },
  "rank-xavien": { name: "XAVIEN", category: "Rank", price: 499 },
  "rank-xavien-plus": { name: "XAVIEN+", category: "Rank", price: 599 },
  "key-spawner": { name: "Spawner Key", category: "Key", price: 20 },
  "key-prime": { name: "Prime Key", category: "Key", price: 40 },
  "key-party": { name: "Party Key", category: "Key", price: 50 },
  "key-xavien": { name: "XAVIEN Key", category: "Key", price: 65 },
  "coins-700": { name: "700 Coins", category: "Coins", price: 90 },
  "coins-1500": { name: "1,500 Coins", category: "Coins", price: 180 },
  "coins-2800": { name: "2,800 Coins", category: "Coins", price: 375 },
  "coins-5560": { name: "5,560 Coins", category: "Coins", price: 680 },
} as const;

export type ProductId = keyof typeof PRODUCTS;

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function requireAdmin() {
  const user = await getUser();
  const roles = user?.app_metadata?.roles ?? [];
  return user && roles.includes("admin") ? user : null;
}

export function clean(value: FormDataEntryValue | null, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}
