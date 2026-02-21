import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { agentId, amount, name } = body;

    if (!amount || typeof amount !== "number" || amount <= 0) {
      return NextResponse.json(
        { error: "amount must be a positive number" },
        { status: 400 }
      );
    }

    if (!agentId && !name) {
      return NextResponse.json(
        { error: "Provide agentId to fund an existing agent, or name to create a new one" },
        { status: 400 }
      );
    }

    let agent;

    if (agentId) {
      agent = await prisma.agent.findUnique({ where: { id: agentId } });
      if (!agent) {
        return NextResponse.json(
          { error: `Agent ${agentId} not found` },
          { status: 404 }
        );
      }
    } else {
      agent = await prisma.agent.create({
        data: { name, balance: 0 },
      });
    }

    const [updatedAgent] = await prisma.$transaction([
      prisma.agent.update({
        where: { id: agent.id },
        data: { balance: { increment: amount } },
      }),
      prisma.transaction.create({
        data: {
          agentId: agent.id,
          amount,
          type: "fund",
          note: agentId ? "Manual fund" : `Initial fund for ${agent.name}`,
        },
      }),
    ]);

    return NextResponse.json(updatedAgent);
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
