import { resetTestDatabase } from './support/test-db';

/** Make sure `journey_test` exists and is migrated before the dev server starts serving. */
export default function globalSetup() {
  resetTestDatabase();
}
