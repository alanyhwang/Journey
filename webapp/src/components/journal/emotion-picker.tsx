import { EMOTIONS } from '@journey/backend/shared';

export function EmotionPicker({ defaultSelected }: { defaultSelected: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {EMOTIONS.map((emotion) => (
        <label
          data-sound="tick"
          key={emotion}
          className="px-frame px-frame-sm px-flat m-1 cursor-pointer bg-page px-3 py-0.5 font-bold capitalize select-none hover:bg-[#fff2cf] has-checked:bg-[#cfe0ef] has-checked:text-[#2f4a66] has-checked:[--ink:#3d6e9e] has-focus-visible:outline-3 has-focus-visible:outline-meadow"
        >
          <input
            type="checkbox"
            name="emotions"
            value={emotion}
            defaultChecked={defaultSelected.includes(emotion)}
            className="sr-only"
          />
          {emotion}
        </label>
      ))}
    </div>
  );
}
