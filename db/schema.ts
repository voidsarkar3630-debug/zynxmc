import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderCode: text("order_code").notNull().unique(),
    minecraftUsername: text("minecraft_username").notNull(),
    discordUsername: text("discord_username").notNull(),
    email: text("email").notNull(),
    productId: text("product_id").notNull(),
    productName: text("product_name").notNull(),
    category: text("category").notNull(),
    priceInr: integer("price_inr").notNull(),
    transactionId: text("transaction_id").notNull(),
    screenshotKey: text("screenshot_key").notNull(),
    screenshotType: text("screenshot_type").notNull(),
    status: text("status").notNull().default("pending"),
    adminNote: text("admin_note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("orders_status_idx").on(table.status),
    index("orders_created_at_idx").on(table.createdAt),
    index("orders_email_idx").on(table.email),
  ],
);
