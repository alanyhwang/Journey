import { getCurrentUser, todayIn } from '@journey/backend';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';

export default async function JournalIndex() {
  await connection();
  const user = await getCurrentUser();
  redirect(`/journal/${todayIn(user.timezone)}`);
}
