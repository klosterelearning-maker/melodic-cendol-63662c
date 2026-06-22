import type { Config } from "@netlify/functions";
import { db } from "../../db/index.js";
import { farmers } from "../../db/schema.js";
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

  // GET: ambil semua pendaftar
  if (req.method === "GET") {
    const all = await db.select().from(farmers).orderBy(desc(farmers.createdAt));
    return Response.json(all, { headers: CORS });
  }

  // POST: daftar petani / pedagang baru
  if (req.method === "POST") {
    const body = await req.json();
    const { name, phone, email, village, district, products, area, experience, sellerType } = body;

    if (!name || !phone || !village || !products) {
      return Response.json(
        { error: "Nama, nomor HP, desa, dan produk wajib diisi." },
        { status: 400, headers: CORS }
      );
    }

    const [farmer] = await db
      .insert(farmers)
      .values({ name, phone, email, village, district, products, area, experience, sellerType: sellerType || "petani" })
      .returning();

    return Response.json(farmer, { status: 201, headers: CORS });
  }

  // PATCH: update status petani
  if (req.method === "PATCH") {
    const url = new URL(req.url);
    const id = parseInt(url.searchParams.get("id") || "0");
    const { status } = await req.json();

    if (!id || !status) {
      return Response.json({ error: "ID dan status diperlukan." }, { status: 400, headers: CORS });
    }

    const [updated] = await db
      .update(farmers)
      .set({ status })
      .where(eq(farmers.id, id))
      .returning();

    return Response.json(updated, { headers: CORS });
  }

  return new Response("Method not allowed", { status: 405, headers: CORS });
};

export const config: Config = {
  path: "/api/farmers",
};
