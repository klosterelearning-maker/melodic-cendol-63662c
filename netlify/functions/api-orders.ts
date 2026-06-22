import type { Config } from "@netlify/functions";
import { db } from "../../db/index.js";
import { orders } from "../../db/schema.js";
import { desc, eq } from "drizzle-orm";

const CORS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
};

export default async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }

  // GET: daftar pesanan
  if (req.method === "GET") {
    const all = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(100);
    return Response.json(all, { headers: CORS });
  }

  // POST: tambah pesanan baru
  if (req.method === "POST") {
    const body = await req.json();
    const { customerName, phone, address, productName, quantity, unit, pricePerUnit, costPerUnit, notes } = body;

    if (!customerName || !phone || !productName || !pricePerUnit) {
      return Response.json(
        { error: "Data pesanan tidak lengkap." },
        { status: 400, headers: CORS }
      );
    }

    const qty   = parseInt(quantity) || 1;
    const price = parseInt(pricePerUnit) || 0;
    const cost  = parseInt(costPerUnit) || 0;

    const [order] = await db
      .insert(orders)
      .values({
        customerName,
        phone,
        address,
        productName,
        quantity: qty,
        unit: unit || "ikat",
        pricePerUnit: price,
        totalPrice: qty * price,
        costPerUnit: cost,
        totalCost: qty * cost,
        notes,
      })
      .returning();

    return Response.json(order, { status: 201, headers: CORS });
  }

  // PATCH: update status pesanan
  if (req.method === "PATCH") {
    const url = new URL(req.url);
    const id = parseInt(url.searchParams.get("id") || "0");
    const { status } = await req.json();

    if (!id || !status) {
      return Response.json({ error: "ID dan status diperlukan." }, { status: 400, headers: CORS });
    }

    const [updated] = await db
      .update(orders)
      .set({ status })
      .where(eq(orders.id, id))
      .returning();

    return Response.json(updated, { headers: CORS });
  }

  return new Response("Method not allowed", { status: 405, headers: CORS });
};

export const config: Config = {
  path: "/api/orders",
};
