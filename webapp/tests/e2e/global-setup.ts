import { resetTestDatabase } from './support/test-db';

export default function globalSetup() {
  resetTestDatabase();
}
