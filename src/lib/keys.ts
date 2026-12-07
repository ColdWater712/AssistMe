import type { InjectionKey } from 'vue';
import type { Feature } from './features';
import type { Block, Task } from './types';

export interface Shell {
  openTask: (task?: Task) => void;
  openBlock: (day: number, block?: Block) => void;
  run: (feature: Feature) => void;
}

export const shellKey: InjectionKey<Shell> = Symbol('shell');
