import type { WorkflowStreamEvent } from "@/components/studio/types";

type StreamOptions = {
  workflowId: string;
  token: string;
  signal: AbortSignal;
  onEvent: (event: WorkflowStreamEvent) => void;
};

function parseFrame(frame: string): WorkflowStreamEvent | null {
  const dataLines = frame
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim());
  if (!dataLines.length) return null;
  try {
    return JSON.parse(dataLines.join("\n")) as WorkflowStreamEvent;
  } catch {
    return null;
  }
}

export async function streamWorkflowEvents({
  workflowId,
  token,
  signal,
  onEvent,
}: StreamOptions): Promise<void> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api"}/workflows/${workflowId}/stream`,
    {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    },
  );

  if (!response.ok || !response.body) {
    throw new Error(`Workflow stream failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() || "";
    for (const frame of frames) {
      const event = parseFrame(frame);
      if (event) onEvent(event);
    }
  }
}
