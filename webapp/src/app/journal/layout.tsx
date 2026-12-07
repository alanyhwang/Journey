import { UndoProvider } from '@/components/journal/undo-toast';

export default function JournalLayout({ children }: { children: React.ReactNode }) {
  return <UndoProvider>{children}</UndoProvider>;
}
