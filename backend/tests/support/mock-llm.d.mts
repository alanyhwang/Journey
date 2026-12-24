export const MOCK_MODEL: string;
export const MOCK_REFLECTION: string;
export const MOCK_REFRAMES: string[];
export const MOCK_SUMMARY: string;

export interface MockLlm {
  url: string;
  requests: {
    model: string;
    stream?: boolean;
    messages: { role: string; content: string }[];
    response_format?: unknown;
  }[];
  close(): Promise<void>;
}

export function startMockLlm(port?: number): Promise<MockLlm>;
