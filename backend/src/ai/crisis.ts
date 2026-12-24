import { z } from 'zod';

import { getEnv } from '../env';
import type { Owner } from '../users/owner';
import { crisisResources, type CrisisKind, type CrisisResource } from './safety';

const crisisResourceListSchema = z.array(
  z.object({ name: z.string().min(1), contact: z.string().min(1), url: z.url().optional() }),
);

export interface CrisisInfo {
  kinds: CrisisKind[];
  resources: CrisisResource[];
}

function resourcesFromEnv(): CrisisResource[] | undefined {
  const json = getEnv().CRISIS_RESOURCES;
  if (!json) return undefined;
  try {
    return crisisResourceListSchema.safeParse(JSON.parse(json)).data;
  } catch {
    return undefined;
  }
}

export function crisisInfoFor(owner: Owner, kinds: CrisisKind[]): CrisisInfo {
  return { kinds, resources: crisisResources(owner.timezone, kinds, resourcesFromEnv()) };
}

export function getCrisisResources(owner: Owner): CrisisResource[] {
  return crisisInfoFor(owner, ['self_harm']).resources;
}
