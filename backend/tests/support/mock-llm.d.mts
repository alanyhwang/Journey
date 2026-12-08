/** Types for mock-llm.mjs (a mock OpenAI-compatible server for tests). */
export const MOCK_MODEL: string;
export const MOCK_REFLECTION: string;
export const MOCK_REFRAMES: string[];
export const MOCK_SUMMARY: string;

export interface MockLlm {
  /** Base URL including /v1, e.g. http://127.0.0.1:52011/v1 */
  url: string;
  /** Every chat-completion request body received, in order. */
  requests: {
    model: string;
    stream?: boolean;
    messages: { role: string; content: string }[];
    response_format?: unknown;
  }[];
  close(): Promise<void>;
}

export function startMockLlm(port?: number): Promise<MockLlm>;
