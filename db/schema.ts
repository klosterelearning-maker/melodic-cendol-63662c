import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

// Tabel petani / pedagang yang mendaftar
export const farmers = pgTable("farmers", {
  id: serial().primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  village: text("village").notNull(),
  district: text("district"),
  products: text("products").notNull(),
  area: text("area"),
  experience: text("experience"),
  sellerType: text("seller_type").notNull().default("petani"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Tabel pesanan
export const orders = pgTable("orders", {
  id: serial().primaryKey(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  address: text("address"),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  unit: text("unit").notNull().default("ikat"),
  pricePerUnit: integer("price_per_unit").notNull(),
  totalPrice: integer("total_price").notNull(),
  costPerUnit: integer("cost_per_unit").notNull().default(0),
  totalCost: integer("total_cost").notNull().default(0),
  status: text("status").notNull().default("pending"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
