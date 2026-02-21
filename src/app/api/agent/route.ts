import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");

    if (!id) {
      const agents = await prisma.agent.findMany({
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(agents);
    }

    const agent = await prisma.agent.findUnique({
      where: { id },
      include: {
        transactions: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });

    if (!agent) {
      return NextResponse.json(
        { error: `Agent ${id} not found` },
        { status: 404 }
      );
    }

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const todaysSpendTxns = await prisma.transaction.findMany({
      where: {
        agentId: id,
        type: "spend",
        createdAt: { gte: todayStart },
      },
    });

    const dailySpend = todaysSpendTxns.reduce((sum, t) => sum + t.amount, 0);

    return NextResponse.json({
      ...agent,
      dailySpend,
      dailyRemaining: agent.dailyLimit - dailySpend,
    });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { agentId, dailyLimit } = body;

    if (!agentId) {
      return NextResponse.json(
        { error: "agentId is required" },
        { status: 400 }
      );
    }

    if (typeof dailyLimit !== "number" || dailyLimit < 0) {
      return NextResponse.json(
        { error: "dailyLimit must be a non-negative number" },
        { status: 400 }
      );
    }

    const agent = await prisma.agent.findUnique({ where: { id: agentId } });
    if (!agent) {
      return NextResponse.json(
        { error: `Agent ${agentId} not found` },
        { status: 404 }
      );
    }

    const updated = await prisma.agent.update({
      where: { id: agentId },
      data: { dailyLimit },
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
