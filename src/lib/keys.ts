import type { InjectionKey } from 'vue';
import type { Task } from './types';

export const openTaskKey: InjectionKey<(task?: Task) => void> = Symbol('openTask');
