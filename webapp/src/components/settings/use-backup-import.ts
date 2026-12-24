import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { importBackup, type ImportResult } from '@/lib/api/backup';

export function useBackupImport() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ImportResult | null>(null);

  const importFile = (file: File, onSettled: () => void) => {
    setResult(null);
    startTransition(async () => {
      const imported = await importBackup(file);
      setResult(imported);
      if (imported.ok) router.refresh();
      onSettled();
    });
  };

  return { pending, result, importFile };
}
