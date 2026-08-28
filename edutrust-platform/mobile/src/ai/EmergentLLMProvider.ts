import { LLMChatParams, LLMChatResult, LLMProvider } from './llmProvider';

// Stub for the real integration. Fill in EMERGENT_API_URL / key handling
// (ideally proxied through the backend, never shipped in the client bundle)
// and this becomes a drop-in replacement for MockLLMProvider — nothing
// else in the app changes because both implement LLMProvider.
export class EmergentLLMProvider implements LLMProvider {
  constructor(
    private config: { apiUrl: string; apiKey?: string } = {
      apiUrl: 'https://api.emergent.example/v1/chat',
    }
  ) {}

  async chat(params: LLMChatParams): Promise<LLMChatResult> {
    const res = await fetch(this.config.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.config.apiKey ? { Authorization: `Bearer ${this.config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        agent_name: params.agentName,
        history: params.history,
        message: params.latestUserMessage,
        known_profile: params.knownProfile,
        // The system prompt should instruct the model to:
        // 1. Speak as `agentName` ("Edu"), never a different persona.
        // 2. Progressively collect the StudentProfile fields defined in
        //    src/ai/profileFields.ts, asking naturally, one topic at a time.
        // 3. Return structured `extracted_fields` alongside the reply.
        // 4. Set `suggested_escalation` when the student asks for a human
        //    or seems stuck, per the Human Counselor Escalation stage in
        //    the AI Pipeline (see docs/Technical_Documentation_v2.md §3).
      }),
    });

    if (!res.ok) {
      throw new Error(`EmergentLLMProvider request failed: ${res.status}`);
    }

    const data = await res.json();
    return {
      reply: data.reply,
      extractedFields: data.extracted_fields ?? {},
      suggestedEscalation: Boolean(data.suggested_escalation),
    };
  }
}
