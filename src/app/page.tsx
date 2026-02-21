"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Wallet,
  ShieldCheck,
  Activity,
  PlusCircle,
  RefreshCw,
  ArrowUpCircle,
  ArrowDownCircle,
} from "lucide-react";

interface Agent {
  id: string;
  name: string;
  balance: number;
  dailyLimit: number;
  createdAt: string;
  updatedAt: string;
  dailySpend?: number;
  dailyRemaining?: number;
  transactions?: Transaction[];
}

interface Transaction {
  id: string;
  agentId: string;
  amount: number;
  type: "fund" | "spend";
  note: string | null;
  createdAt: string;
}

export default function Dashboard() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);

  const [newAgentName, setNewAgentName] = useState("");
  const [newAgentFund, setNewAgentFund] = useState("");
  const [fundAmount, setFundAmount] = useState("");
  const [newLimit, setNewLimit] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);

  const fetchAgents = useCallback(async () => {
    const res = await fetch("/api/agent");
    const data = await res.json();
    setAgents(data);
    setLoading(false);
  }, []);

  const fetchAgentDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/agent?id=${id}`);
    const data = await res.json();
    setSelectedAgent(data);
  }, []);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgentName.trim()) return;
    const amount = parseFloat(newAgentFund) || 0;
    const res = await fetch("/api/fund", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newAgentName.trim(),
        amount: amount > 0 ? amount : 0.01,
      }),
    });
    if (res.ok) {
      const agent = await res.json();
      setNewAgentName("");
      setNewAgentFund("");
      setShowCreateForm(false);
      await fetchAgents();
      fetchAgentDetail(agent.id);
    }
  };

  const handleFund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent) return;
    const amount = parseFloat(fundAmount);
    if (!amount || amount <= 0) return;
    const res = await fetch("/api/fund", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId: selectedAgent.id, amount }),
    });
    if (res.ok) {
      setFundAmount("");
      await fetchAgents();
      fetchAgentDetail(selectedAgent.id);
    }
  };

  const handleUpdateLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent) return;
    const limit = parseFloat(newLimit);
    if (isNaN(limit) || limit < 0) return;
    const res = await fetch("/api/agent", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId: selectedAgent.id, dailyLimit: limit }),
    });
    if (res.ok) {
      setNewLimit("");
      await fetchAgents();
      fetchAgentDetail(selectedAgent.id);
    }
  };

  const selectAgent = (agent: Agent) => {
    fetchAgentDetail(agent.id);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <RefreshCw className="w-6 h-6 animate-spin text-neutral-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-6 h-6 text-emerald-500" />
            <h1 className="text-xl font-semibold tracking-tight">Krill</h1>
            <span className="text-xs text-neutral-400 ml-1">v1</span>
          </div>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            New Agent
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {showCreateForm && (
          <form
            onSubmit={handleCreateAgent}
            className="mb-8 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900"
          >
            <h2 className="text-sm font-medium mb-3 text-neutral-500 uppercase tracking-wide">
              Create Agent
            </h2>
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Agent name"
                value={newAgentName}
                onChange={(e) => setNewAgentName(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Initial funds ($)"
                value={newAgentFund}
                onChange={(e) => setNewAgentFund(e.target.value)}
                className="w-40 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors cursor-pointer"
              >
                Create
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8">
          {/* Agent List */}
          <div>
            <h2 className="text-xs font-medium text-neutral-400 uppercase tracking-wide mb-3">
              Agents
            </h2>
            {agents.length === 0 ? (
              <p className="text-sm text-neutral-400">
                No agents yet. Create one to get started.
              </p>
            ) : (
              <div className="space-y-2">
                {agents.map((agent) => (
                  <button
                    key={agent.id}
                    onClick={() => selectAgent(agent)}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                      selectedAgent?.id === agent.id
                        ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950"
                        : "border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{agent.name}</span>
                      <span className="text-sm font-mono text-emerald-600 dark:text-emerald-400">
                        ${agent.balance.toFixed(2)}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-400 mt-1 font-mono">
                      {agent.id}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Agent Detail */}
          {selectedAgent ? (
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center gap-2 text-neutral-400 mb-2">
                    <Wallet className="w-4 h-4" />
                    <span className="text-xs font-medium uppercase tracking-wide">
                      Balance
                    </span>
                  </div>
                  <p className="text-2xl font-semibold font-mono text-emerald-600 dark:text-emerald-400">
                    ${selectedAgent.balance.toFixed(2)}
                  </p>
                </div>

                <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center gap-2 text-neutral-400 mb-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span className="text-xs font-medium uppercase tracking-wide">
                      Daily Limit
                    </span>
                  </div>
                  <p className="text-2xl font-semibold font-mono">
                    ${selectedAgent.dailyLimit.toFixed(2)}
                  </p>
                </div>

                <div className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center gap-2 text-neutral-400 mb-2">
                    <Activity className="w-4 h-4" />
                    <span className="text-xs font-medium uppercase tracking-wide">
                      Spent Today
                    </span>
                  </div>
                  <p className="text-2xl font-semibold font-mono">
                    ${(selectedAgent.dailySpend ?? 0).toFixed(2)}
                    <span className="text-sm text-neutral-400 ml-1">
                      / ${selectedAgent.dailyLimit.toFixed(2)}
                    </span>
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <form
                  onSubmit={handleFund}
                  className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800"
                >
                  <h3 className="text-sm font-medium mb-3 text-neutral-500">
                    Add Funds
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      placeholder="Amount ($)"
                      value={fundAmount}
                      onChange={(e) => setFundAmount(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors cursor-pointer"
                    >
                      Fund
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={handleUpdateLimit}
                  className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800"
                >
                  <h3 className="text-sm font-medium mb-3 text-neutral-500">
                    Update Daily Limit
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder={`Current: $${selectedAgent.dailyLimit.toFixed(2)}`}
                      value={newLimit}
                      onChange={(e) => setNewLimit(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-neutral-700 text-white text-sm font-medium hover:bg-neutral-600 transition-colors cursor-pointer"
                    >
                      Set
                    </button>
                  </div>
                </form>
              </div>

              {/* Transaction History */}
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                <div className="px-5 py-3 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900">
                  <h3 className="text-sm font-medium text-neutral-500">
                    Recent Transactions
                  </h3>
                </div>
                {selectedAgent.transactions &&
                selectedAgent.transactions.length > 0 ? (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {selectedAgent.transactions.map((txn) => (
                      <div
                        key={txn.id}
                        className="px-5 py-3 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          {txn.type === "fund" ? (
                            <ArrowUpCircle className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <ArrowDownCircle className="w-4 h-4 text-red-400" />
                          )}
                          <div>
                            <span className="text-sm font-medium capitalize">
                              {txn.type}
                            </span>
                            {txn.note && (
                              <span className="text-xs text-neutral-400 ml-2">
                                {txn.note}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <span
                            className={`text-sm font-mono font-medium ${
                              txn.type === "fund"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-red-500"
                            }`}
                          >
                            {txn.type === "fund" ? "+" : "-"}$
                            {txn.amount.toFixed(2)}
                          </span>
                          <div className="text-xs text-neutral-400">
                            {new Date(txn.createdAt).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="px-5 py-8 text-center text-sm text-neutral-400">
                    No transactions yet
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-neutral-400 text-sm">
              Select an agent to view details
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
