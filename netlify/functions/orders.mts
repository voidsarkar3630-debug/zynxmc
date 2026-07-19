import { getStore } from "@netlify/blobs";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { orders } from "../../db/schema.js";
import { clean, json, PRODUCTS, requireAdmin, type ProductId } from "./_shared.js";

const allowedStatuses = new Set(["pending", "approved", "rejected"]);
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

async function createOrder(request: Request) {
  const form = await request.formData();
  const minecraftUsername = clean(form.get("minecraftUsername"), 16);
  const discordUsername = clean(form.get("discordUsername"), 64);
  const email = clean(form.get("email"), 160).toLowerCase();
  const productId = clean(form.get("productId"), 40) as ProductId;
  const transactionId = clean(form.get("transactionId"), 80);
  const screenshot = form.get("screenshot");
  const product = PRODUCTS[productId];

  if (!/^[A-Za-z0-9_]{3,16}$/.test(minecraftUsername)) return json({ error: "Enter a valid Minecraft username." }, 400);
  if (discordUsername.length < 2) return json({ error: "Enter a valid Discord username." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
  if (!product) return json({ error: "Select a valid product." }, 400);
  if (transactionId.length < 6) return json({ error: "Enter the UPI transaction reference." }, 400);
  if (!(screenshot instanceof File) || screenshot.size === 0) return json({ error: "Upload your payment screenshot." }, 400);
  if (!allowedTypes.has(screenshot.type) || screenshot.size > 5 * 1024 * 1024) {
    return json({ error: "Screenshot must be JPG, PNG, or WebP and under 5 MB." }, 400);
  }

  const id = crypto.randomUUID();
  const orderCode = `ZYNX-${Date.now().toString(36).toUpperCase()}-${id.slice(0, 4).toUpperCase()}`;
  const extension = screenshot.type === "image/png" ? "png" : screenshot.type === "image/webp" ? "webp" : "jpg";
  const screenshotKey = `orders/${id}/payment.${extension}`;
  const store = getStore({ name: "payment-screenshots", consistency: "strong" });
  await store.set(screenshotKey, await screenshot.arrayBuffer(), {
    metadata: { contentType: screenshot.type, orderId: id },
  });

  try {
    await db.insert(orders).values({
      id,
      orderCode,
      minecraftUsername,
      discordUsername,
      email,
      productId,
      productName: product.name,
      category: product.category,
      priceInr: product.price,
      transactionId,
      screenshotKey,
      screenshotType: screenshot.type,
    });
  } catch (error) {
    await store.delete(screenshotKey);
    throw error;
  }

  return json({ success: true, orderCode }, 201);
}

async function listOrders(request: Request) {
  if (!(await requireAdmin())) return json({ error: "Unauthorized" }, 401);
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const search = url.searchParams.get("search")?.trim().toLowerCase();
  const conditions = [];
  if (status && allowedStatuses.has(status)) conditions.push(eq(orders.status, status));
  if (search) {
    const pattern = `%${search}%`;
    conditions.push(sql`(lower(${orders.orderCode}) like ${pattern} or lower(${orders.minecraftUsername}) like ${pattern} or lower(${orders.email}) like ${pattern})`);
  }

  const rows = await db
    .select({
      id: orders.id,
      orderCode: orders.orderCode,
      minecraftUsername: orders.minecraftUsername,
      discordUsername: orders.discordUsername,
      email: orders.email,
      productName: orders.productName,
      category: orders.category,
      priceInr: orders.priceInr,
      transactionId: orders.transactionId,
      status: orders.status,
      adminNote: orders.adminNote,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
    })
    .from(orders)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(200);

  const [totals] = await db
    .select({
      total: sql<number>`count(*)::int`,
      pending: sql<number>`count(*) filter (where ${orders.status} = 'pending')::int`,
      approved: sql<number>`count(*) filter (where ${orders.status} = 'approved')::int`,
      rejected: sql<number>`count(*) filter (where ${orders.status} = 'rejected')::int`,
      revenue: sql<number>`coalesce(sum(${orders.priceInr}) filter (where ${orders.status} = 'approved'), 0)::int`,
    })
    .from(orders);

  return json({ orders: rows, stats: totals });
}

async function updateOrder(request: Request, id: string) {
  if (!(await requireAdmin())) return json({ error: "Unauthorized" }, 401);
  const payload = await request.json().catch(() => ({})) as { status?: string; adminNote?: string };
  if (!payload.status || !allowedStatuses.has(payload.status)) return json({ error: "Invalid status." }, 400);

  const [updated] = await db
    .update(orders)
    .set({ status: payload.status, adminNote: String(payload.adminNote || "").trim().slice(0, 500), updatedAt: new Date() })
    .where(eq(orders.id, id))
    .returning({ id: orders.id });
  return updated ? json({ success: true }) : json({ error: "Order not found." }, 404);
}

async function deleteOrder(id: string) {
  if (!(await requireAdmin())) return json({ error: "Unauthorized" }, 401);
  const [deleted] = await db.delete(orders).where(eq(orders.id, id)).returning({ screenshotKey: orders.screenshotKey });
  if (!deleted) return json({ error: "Order not found." }, 404);
  await getStore({ name: "payment-screenshots", consistency: "strong" }).delete(deleted.screenshotKey);
  return json({ success: true });
}

export default async (request: Request) => {
  try {
    const id = new URL(request.url).pathname.split("/").filter(Boolean).at(-1);
    if (request.method === "POST") return await createOrder(request);
    if (request.method === "GET") return await listOrders(request);
    if (request.method === "PATCH" && id && id !== "orders") return await updateOrder(request, id);
    if (request.method === "DELETE" && id && id !== "orders") return await deleteOrder(id);
    return json({ error: "Method not allowed." }, 405);
  } catch (error) {
    console.error("Order API error", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "The order service is temporarily unavailable." }, 500);
  }
};
