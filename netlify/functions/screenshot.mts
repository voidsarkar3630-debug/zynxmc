import { getStore } from "@netlify/blobs";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { orders } from "../../db/schema.js";
import { json, requireAdmin } from "./_shared.js";

export default async (request: Request) => {
  if (!(await requireAdmin())) return json({ error: "Unauthorized" }, 401);
  const id = new URL(request.url).pathname.split("/").filter(Boolean).at(-1);
  if (!id || id === "screenshot") return json({ error: "Order not found." }, 404);

  const [order] = await db
    .select({ key: orders.screenshotKey, type: orders.screenshotType })
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  if (!order) return json({ error: "Order not found." }, 404);

  const image = await getStore({ name: "payment-screenshots", consistency: "strong" }).get(order.key, { type: "arrayBuffer" });
  if (!image) return json({ error: "Screenshot not found." }, 404);
  return new Response(image, {
    headers: {
      "Content-Type": order.type,
      "Content-Disposition": `inline; filename="${id}-payment"`,
      "Cache-Control": "private, no-store",
    },
  });
};
