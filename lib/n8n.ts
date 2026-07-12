const n8nBaseUrl = process.env.EXPO_PUBLIC_N8N_BASE_URL;

export type AiChatResponse = {
  reply: string;
  disclaimer?: string;
  source: string;
};

export async function sendAiChatMessage(input: Record<string, unknown>, jwt?: string) {
  if (!n8nBaseUrl) {
    return {
      reply: "Demo AI is active. Connect EXPO_PUBLIC_N8N_BASE_URL to use your n8n in-app AI workflow.",
      disclaimer: "Fitness guidance only. For pain or medical concerns, speak to a qualified professional.",
      source: "demo-ai"
    } satisfies AiChatResponse;
  }

  const response = await fetch(`${n8nBaseUrl}/webhook/gympro/ai-chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {})
    },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw new Error(`AI chat failed: ${response.status}`);
  }

  return response.json() as Promise<AiChatResponse>;
}

export async function sendAppEvent(event: Record<string, unknown>, jwt?: string) {
  if (!n8nBaseUrl) {
    return { ok: true, source: "demo-event", event };
  }

  const response = await fetch(`${n8nBaseUrl}/webhook/gympro/app-event`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {})
    },
    body: JSON.stringify(event)
  });

  if (!response.ok) {
    throw new Error(`App event failed: ${response.status}`);
  }

  return response.json();
}
