import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/api-auth";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export async function GET(req: NextRequest) {
  try {
    const admin = await requireRole(req, "SUPER_ADMIN");
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const now = new Date();
    const dayAgo = new Date(now.getTime() - DAY_MS);

    const [
      totalUsers,
      totalTrades,
      activeTrades,
      activeTradesRecent,
      revenueAgg,
      totalDepositsAgg,
      totalWithdrawalsAgg,
      todayDepositsAgg,
      todayWithdrawalsAgg,
      pendingApprovals,
      recentSettledTrades,
      coinVolumeGroups,
    ] = await Promise.all([
      db.user.count(),
      db.trade.count(),
      db.trade.count({ where: { status: "ACTIVE" } }),
      db.trade.findMany({
        where: { createdAt: { gte: dayAgo } },
        select: { userId: true },
        distinct: ["userId"],
      }),
      db.trade.aggregate({
        where: { status: "SETTLED" },
        _sum: { profit: true },
      }),
      db.transaction.aggregate({
        where: { type: "DEPOSIT", status: "APPROVED" },
        _sum: { amount: true },
      }),
      db.transaction.aggregate({
        where: {
          type: "WITHDRAWAL",
          status: { in: ["APPROVED", "PENDING"] },
        },
        _sum: { amount: true },
      }),
      db.transaction.aggregate({
        where: {
          type: "DEPOSIT",
          status: "APPROVED",
          createdAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
        },
        _sum: { amount: true },
      }),
      db.transaction.aggregate({
        where: {
          type: "WITHDRAWAL",
          status: { in: ["APPROVED", "PENDING"] },
          createdAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
        },
        _sum: { amount: true },
      }),
      db.transaction.count({ where: { status: "PENDING" } }),
      db.trade.findMany({
        where: {
          status: "SETTLED",
          settledAt: { gte: new Date(now.getTime() - 7 * DAY_MS) },
        },
        select: { profit: true, settledAt: true },
      }),
      db.trade.groupBy({
        by: ["symbol"],
        _count: { _all: true },
        orderBy: { _count: { symbol: "desc" } },
        take: 5,
      }),
    ]);

    // revenue = house profit = -1 * sum(profit) on SETTLED trades
    const revenue = -(revenueAgg._sum.profit ?? 0);

    // Build revenue series for the last 7 days
    const seriesBuckets: { date: string; revenue: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dayEnd = new Date(dayStart.getTime() + DAY_MS);
      const dayRevenue = recentSettledTrades
        .filter((t) => {
          const ts = t.settledAt?.getTime() ?? 0;
          return ts >= dayStart.getTime() && ts < dayEnd.getTime();
        })
        .reduce((sum, t) => sum + -(t.profit ?? 0), 0);
      seriesBuckets.push({
        date: WEEKDAY[dayStart.getDay()],
        revenue: Math.round(dayRevenue * 100) / 100,
      });
    }

    const coinVolume = coinVolumeGroups.map((g) => ({
      symbol: g.symbol,
      count: g._count._all,
    }));

    return NextResponse.json({
      totalUsers,
      activeUsers: activeTradesRecent.length,
      totalTrades,
      activeTrades,
      revenue,
      totalDeposits: totalDepositsAgg._sum.amount ?? 0,
      totalWithdrawals: totalWithdrawalsAgg._sum.amount ?? 0,
      todayDeposits: todayDepositsAgg._sum.amount ?? 0,
      todayWithdrawals: todayWithdrawalsAgg._sum.amount ?? 0,
      pendingApprovals,
      revenueSeries: seriesBuckets,
      coinVolume,
    });
  } catch (err: any) {
    console.error("admin/stats error", err);
    return NextResponse.json(
      { error: "Failed to load admin stats" },
      { status: 500 },
    );
  }
}
