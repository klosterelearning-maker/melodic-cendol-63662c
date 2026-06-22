import type { Config } from "@netlify/functions";
import { db } from "../../db/index.js";
import { farmers, orders } from "../../db/schema.js";
import { sql, count, sum, gte } from "drizzle-orm";

const CORS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

export default async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }

  if (req.method !== "GET") {
    return new Response("Method not allowed", { status: 405, headers: CORS });
  }

  // Total petani terdaftar
  const [farmerCount] = await db.select({ total: count() }).from(farmers);

  // Total pesanan
  const [orderCount] = await db.select({ total: count() }).from(orders);

  // Total pendapatan (non-cancelled)
  const [revenueResult] = await db
    .select({ total: sum(orders.totalPrice) })
    .from(orders)
    .where(sql`${orders.status} != 'cancelled'`);

  // Total modal/biaya (non-cancelled)
  const [costResult] = await db
    .select({ total: sum(orders.totalCost) })
    .from(orders)
    .where(sql`${orders.status} != 'cancelled'`);

  const totalRevenue = Number(revenueResult.total || 0);
  const totalCost    = Number(costResult.total || 0);
  const totalProfit  = totalRevenue - totalCost;

  // Pesanan bulan ini
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [monthlyOrders] = await db
    .select({ total: count() })
    .from(orders)
    .where(gte(orders.createdAt, startOfMonth));

  const [monthlyRevenueRes] = await db
    .select({ total: sum(orders.totalPrice) })
    .from(orders)
    .where(sql`${orders.createdAt} >= ${startOfMonth} AND ${orders.status} != 'cancelled'`);

  const [monthlyCostRes] = await db
    .select({ total: sum(orders.totalCost) })
    .from(orders)
    .where(sql`${orders.createdAt} >= ${startOfMonth} AND ${orders.status} != 'cancelled'`);

  const monthlyRevenue = Number(monthlyRevenueRes.total || 0);
  const monthlyCost    = Number(monthlyCostRes.total || 0);
  const monthlyProfit  = monthlyRevenue - monthlyCost;

  // Pesanan per hari 7 hari terakhir
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const dailyOrders = await db
    .select({
      date: sql<string>`DATE(${orders.createdAt})`,
      count: count(),
      revenue: sum(orders.totalPrice),
      cost: sum(orders.totalCost),
    })
    .from(orders)
    .where(gte(orders.createdAt, sevenDaysAgo))
    .groupBy(sql`DATE(${orders.createdAt})`)
    .orderBy(sql`DATE(${orders.createdAt})`);

  // Produk terlaris dengan data laba
  const topProducts = await db
    .select({
      productName: orders.productName,
      totalOrders: count(),
      totalRevenue: sum(orders.totalPrice),
      totalCost: sum(orders.totalCost),
    })
    .from(orders)
    .groupBy(orders.productName)
    .orderBy(sql`count(*) DESC`)
    .limit(6);

  // Status pesanan breakdown
  const statusBreakdown = await db
    .select({
      status: orders.status,
      count: count(),
    })
    .from(orders)
    .groupBy(orders.status);

  // Petani breakdown by status
  const farmerStatusBreakdown = await db
    .select({
      status: farmers.status,
      count: count(),
    })
    .from(farmers)
    .groupBy(farmers.status);

  // Petani breakdown by type
  const farmerTypeBreakdown = await db
    .select({
      sellerType: farmers.sellerType,
      count: count(),
    })
    .from(farmers)
    .groupBy(farmers.sellerType);

  return Response.json(
    {
      summary: {
        totalFarmers: farmerCount.total,
        totalOrders: orderCount.total,
        totalRevenue,
        totalCost,
        totalProfit,
        profitMargin: totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0,
        monthlyOrders: monthlyOrders.total,
        monthlyRevenue,
        monthlyCost,
        monthlyProfit,
      },
      dailyOrders,
      topProducts: topProducts.map(p => ({
        ...p,
        totalRevenue: Number(p.totalRevenue || 0),
        totalCost: Number(p.totalCost || 0),
        totalProfit: Number(p.totalRevenue || 0) - Number(p.totalCost || 0),
      })),
      statusBreakdown,
      farmerStatusBreakdown,
      farmerTypeBreakdown,
    },
    { headers: CORS }
  );
};

export const config: Config = {
  path: "/api/dashboard",
};
