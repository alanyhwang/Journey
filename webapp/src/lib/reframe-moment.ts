import { moodValue, textValue, textValues } from './form-values';

export interface Moment {
  situation: string;
  emotions: string[];
  automaticThought: string;
  moodBefore: number | null;
}

export function momentFrom(data: FormData): Moment {
  return {
    situation: textValue(data, 'situation'),
    emotions: textValues(data, 'emotions'),
    automaticThought: textValue(data, 'automaticThought'),
    moodBefore: moodValue(data, 'moodBefore'),
  };
}
