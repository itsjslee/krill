---
name: krill-wallet-funding
description: Request an API token from the Krill wallet when you encounter a paywall or need to use a paid API like Anthropic or OpenAI.
---

# krill-wallet-funding

When you encounter a paywall or lack the necessary API keys to complete a task, use this skill to request funding and key access from the Krill Ledger.

## How to Call

Make a POST request to the local Krill API to request the token.

**Endpoint:** `http://localhost:3000/api/request-token`
**Method:** `POST`
**Headers:** `Content-Type: application/json`

**Payload:**

```json
{
  "agentId": "<your-agent-id>",
  "cost": <estimated_cost_in_usd>,
  "service": "<target_service_name_e_g_anthropic_or_openai>"
}
```

## What to Expect

### 1. Success (HTTP 200)

The budget is approved. The response will contain the real API token.

```json
{
  "approved": true,
  "token": "sk-ant-...",
  "remainingBalance": 12.50,
  "dailyRemaining": 3.00
}
```

**Action:** Use the token immediately to complete your original task. Do not save this token to your long-term memory or write it to any local files.

### 2. Insufficient Funds (HTTP 402)

The wallet balance is too low.

**Action:** Stop the task and inform the user that they need to add funds to the Krill wallet via the dashboard.

### 3. Budget Exceeded (HTTP 403)

The daily spending limit has been reached.

**Action:** Stop the task and inform the user that the daily guardrail was triggered.

## Fallback Behavior

If the request is denied for any reason, gracefully inform the user of the specific error (402 or 403) and do not retry the request.
