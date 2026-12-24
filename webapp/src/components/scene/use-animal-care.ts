import type { InteractionKind } from '@journey/backend/shared';
import { useRef, useState } from 'react';

import { countInteractionAction } from '@/app/actions/delight';
import { usePreferences } from '@/components/providers/preferences-provider';
import type { AnimalKind, AnimalSpec } from '@/lib/scene/animals';
import type { MeadowStage } from '@/lib/scene/meadow-stage';

const HEART_FLOATS_MS = 1200;
const CATS: readonly AnimalKind[] = ['siamese', 'cat', 'cat-nap'];

export interface FloatingHeart {
  kind: AnimalKind;
  id: number;
}

export const countInteraction = (kind: InteractionKind) => void countInteractionAction(kind);

export function useAnimalCare(stage: MeadowStage) {
  const { play } = usePreferences();
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);
  const lastHeartId = useRef(0);

  const floatHeart = (kind: AnimalKind) => {
    const id = ++lastHeartId.current;
    setHearts((current) => [...current, { kind, id }]);
    window.setTimeout(
      () => setHearts((current) => current.filter((heart) => heart.id !== id)),
      HEART_FLOATS_MS,
    );
  };

  const pet = (animal: AnimalSpec) => {
    stage.pet(animal);
    play(animal.sound);
    floatHeart(animal.kind);
    if (CATS.includes(animal.kind)) countInteraction('pet_cat');
  };

  const stroke = (animal: AnimalSpec, x: number) => {
    if (!CATS.includes(animal.kind) || !stage.strokeCat(animal.kind, x)) return;
    play('purr');
    floatHeart(animal.kind);
    countInteraction('pet_cat');
  };

  return { hearts, pet, stroke };
}
