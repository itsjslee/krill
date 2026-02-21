import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SERVICE_KEYS: Record<string, string | undefined> = {
  anthropic: process.env.ANTHROPIC_API_KEY,
  openai: process.env.OPENAI_API_KEY,
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { agentId, cost, service } = body;

    if (!agentId || typeof cost !== "number" || cost <= 0 || !service) {
      return NextResponse.json(
        { error: "agentId (string), cost (positive number), and service (string) are required" },
        { status: 400 }
      );
    }

    const serviceKey = SERVICE_KEYS[service];
    if (!serviceKey) {
      const known = Object.keys(SERVICE_KEYS).join(", ");
      return NextResponse.json(
        { error: `Unknown service "${service}". Supported: ${known}` },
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

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const todaysSpendTxns = await prisma.transaction.findMany({
      where: {
        agentId,
        type: "spend",
        createdAt: { gte: todayStart },
      },
    });

    const dailySpend = todaysSpendTxns.reduce((sum, t) => sum + t.amount, 0);

    if (dailySpend + cost > agent.dailyLimit) {
      return NextResponse.json(
        {
          approved: false,
          error: "Daily spending limit exceeded",
          dailyLimit: agent.dailyLimit,
          dailySpend,
          requested: cost,
        },
        { status: 403 }
      );
    }

    if (agent.balance < cost) {
      return NextResponse.json(
        {
          approved: false,
          error: "Insufficient funds",
          balance: agent.balance,
          requested: cost,
        },
        { status: 402 }
      );
    }

    const [updatedAgent] = await prisma.$transaction([
      prisma.agent.update({
        where: { id: agentId },
        data: { balance: { decrement: cost } },
      }),
      prisma.transaction.create({
        data: {
          agentId,
          amount: cost,
          type: "spend",
          note: service,
        },
      }),
    ]);

    return NextResponse.json({
      approved: true,
      token: serviceKey,
      remainingBalance: updatedAgent.balance,
      dailyRemaining: agent.dailyLimit - (dailySpend + cost),
    });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
