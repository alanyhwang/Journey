import { isAiError, type AiErrorCode } from './types';

export interface AiFailure {
  code: AiErrorCode;
  message: string;
}

function logErrorNameOnly(activity: string, error: unknown): void {
  console.error(`${activity} failed:`, (error as Error).name);
}

export function toAiFailure(error: unknown, activity: string): AiFailure {
  if (isAiError(error)) return { code: error.code, message: error.message };
  logErrorNameOnly(activity, error);
  return { code: 'failed', message: 'Something went wrong talking to the AI.' };
}
