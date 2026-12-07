/**
 * Public API of @journey/backend — the only entry point the webapp imports.
 * Keep the database client and raw queries behind this boundary; expose services instead.
 * Server-only: never import this from a client component.
 */
export { getCurrentUser } from './auth/current-user';
export { checkDatabase } from './db/health';
export type { Settings, User } from './db/schema';
