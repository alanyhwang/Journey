import type { ConnectionCheck } from '@journey/backend/shared';
import { useId } from 'react';

import { EYEBROW } from '@/components/ui/text-styles';
import { WoodenButton } from '@/components/ui/wooden-button';

export function ModelPicker({
  model,
  modelChanged,
  isLocal,
  connection,
  pending,
  onModelChange,
  onSave,
  onTestConnection,
}: {
  model: string;
  modelChanged: boolean;
  isLocal: boolean;
  connection: ConnectionCheck | null;
  pending: boolean;
  onModelChange: (model: string) => void;
  onSave: () => void;
  onTestConnection: () => void;
}) {
  const modelsId = useId();

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="ai-model" className={EYEBROW}>
        Model
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id="ai-model"
          value={model}
          onChange={(e) => onModelChange(e.target.value)}
          list={modelsId}
          placeholder={isLocal ? 'Blank = the server’s first model' : 'Model name'}
          className="px-field min-w-[280px] px-3 py-1.5 font-display text-base"
        />
        <datalist id={modelsId}>
          {connection?.models.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        <button
          type="button"
          data-sound="tick"
          disabled={pending || !modelChanged}
          onClick={onSave}
          className="px-frame px-frame-sm px-btn m-1 px-3 py-1 text-sm font-bold"
        >
          Save model
        </button>
        <WoodenButton size="sm" disabled={pending} onClick={onTestConnection}>
          Test connection
        </WoodenButton>
      </div>
      {connection ? (
        <p
          role="status"
          className={`text-sm font-bold ${connection.ok ? 'text-meadow' : 'text-[#a3402c]'}`}
        >
          {connection.ok ? '✓ ' : '✗ '}
          {connection.message}
        </p>
      ) : null}
    </div>
  );
}
