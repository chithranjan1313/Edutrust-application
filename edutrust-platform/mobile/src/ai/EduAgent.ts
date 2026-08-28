import { ChatMessage, StudentProfile } from '../types';
import { getLLMProvider, AGENT_NAME } from './index';

export interface TurnResult {
  assistantMessage: ChatMessage;
  extractedFields: Partial<StudentProfile>;
  suggestedEscalation: boolean;
}

// The single entry point screens/context use to talk to "Edu". Everything
// downstream (which provider, how extraction works, how questions are
// phrased) is an implementation detail behind LLMProvider.
export async function runTurn(params: {
  history: ChatMessage[];
  userMessage: string;
  knownProfile: Partial<StudentProfile>;
}): Promise<TurnResult> {
  const provider = getLLMProvider();
  const result = await provider.chat({
    history: params.history,
    latestUserMessage: params.userMessage,
    knownProfile: params.knownProfile,
    agentName: AGENT_NAME,
  });

  const assistantMessage: ChatMessage = {
    id: `msg_${Date.now()}_a`,
    role: 'assistant',
    content: result.reply,
    createdAt: new Date().toISOString(),
    extractedFields: result.extractedFields,
  };

  return {
    assistantMessage,
    extractedFields: result.extractedFields,
    suggestedEscalation: result.suggestedEscalation,
  };
}

export function openingGreeting(): ChatMessage {
  return {
    id: 'msg_greeting',
    role: 'assistant',
    content: `Hi, I'm ${AGENT_NAME} 👋 Your AI study-abroad counselor. Whenever you're ready, tell me a little about yourself and I'll take it from there.`,
    createdAt: new Date().toISOString(),
  };
}
