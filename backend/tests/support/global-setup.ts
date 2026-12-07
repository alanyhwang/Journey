import { prepareTestDb } from './prepare-test-db';

export default async function setup() {
  await prepareTestDb();
}
