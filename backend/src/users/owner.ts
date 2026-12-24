import type { User } from '../db/schema';

export type Owner = Pick<User, 'id' | 'timezone'>;
export type OwnerId = Pick<User, 'id'>;
