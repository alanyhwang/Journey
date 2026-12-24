import type { Season } from '@/lib/season';

export interface NatureBeds {
  sources: AudioScheduledSourceNode[];
  leafRustle: AudioParam;
}

interface NoiseBed {
  type: BiquadFilterType;
  freq: number;
  q?: number;
  gain: number;
  swayHz?: number;
  swayDepth?: number;
}

export function buildNatureBeds(
  ctx: AudioContext,
  noise: AudioBuffer,
  seasons: Record<Season, GainNode>,
): NatureBeds {
  const sources: AudioScheduledSourceNode[] = [];

  const modulate = (param: AudioParam, hz: number, depth: number) => {
    const osc = ctx.createOscillator();
    osc.frequency.value = hz;
    const amount = ctx.createGain();
    amount.gain.value = depth;
    osc.connect(amount).connect(param);
    osc.start();
    sources.push(osc);
  };

  const loopNoise = (into: AudioNode, bed: NoiseBed) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = bed.type;
    filter.frequency.value = bed.freq;
    if (bed.q) filter.Q.value = bed.q;
    const gain = ctx.createGain();
    gain.gain.value = bed.gain;
    src.connect(filter).connect(gain).connect(into);
    src.start(0, Math.random() * 3.5);
    sources.push(src);
    if (bed.swayHz && bed.swayDepth) modulate(gain.gain, bed.swayHz, bed.swayDepth);
    return { loudness: gain.gain, filterFrequency: filter.frequency };
  };

  const addBreeze = () =>
    loopNoise(seasons.spring, {
      type: 'lowpass',
      freq: 500,
      gain: 0.25,
      swayHz: 0.07,
      swayDepth: 0.15,
    });

  const addCicadas = () => {
    const cicadas = loopNoise(seasons.summer, {
      type: 'bandpass',
      freq: 4600,
      q: 6,
      gain: 0.1,
      swayHz: 0.05,
      swayDepth: 0.08,
    });
    const buzzHz = 38;
    modulate(cicadas.loudness, buzzHz, 0.06);
  };

  const addStream = () =>
    loopNoise(seasons.summer, {
      type: 'bandpass',
      freq: 1100,
      q: 0.6,
      gain: 0.16,
      swayHz: 0.3,
      swayDepth: 0.04,
    });

  const addLightRain = () =>
    loopNoise(seasons.autumn, { type: 'bandpass', freq: 2600, q: 0.4, gain: 0.06 });

  const addSilentLeafRustle = () =>
    loopNoise(seasons.autumn, { type: 'highpass', freq: 3000, gain: 0 }).loudness;

  const addPineWind = () => {
    const wind = loopNoise(seasons.winter, {
      type: 'bandpass',
      freq: 500,
      q: 1.2,
      gain: 0.3,
      swayHz: 0.06,
      swayDepth: 0.2,
    });
    const whistleSweepHz = 0.045;
    modulate(wind.filterFrequency, whistleSweepHz, 260);
  };

  const addFireRumble = () => loopNoise(seasons.winter, { type: 'lowpass', freq: 160, gain: 0.25 });

  addBreeze();
  addCicadas();
  addStream();
  addLightRain();
  const leafRustle = addSilentLeafRustle();
  addPineWind();
  addFireRumble();

  return { sources, leafRustle };
}
