import { prepareTestDb } from '../../scripts/prepare-test-db';

export default async function setup() {
  await prepareTestDb();
}
