import { LLMProvider } from './llmProvider';
import { MockLLMProvider } from './MockLLMProvider';
import { EmergentLLMProvider } from './EmergentLLMProvider';

export * from './llmProvider';
export * from './profileFields';
export * from './conversationEngine';
export { MockLLMProvider, EmergentLLMProvider };

export const AGENT_NAME = 'Edu';

// Single switch point for which brain powers Edu. Defaults to the offline
// mock so the app runs with zero external dependencies out of the box.
let activeProvider: LLMProvider = new MockLLMProvider();

export function getLLMProvider(): LLMProvider {
  return activeProvider;
}

export function setLLMProvider(provider: LLMProvider): void {
  activeProvider = provider;
}
