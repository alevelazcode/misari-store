import { SHOW_FIXTURES } from 'astro:env/server';
import { isPublic, type Publishable } from './visibility.ts';

/** Build-time visibility using the SHOW_FIXTURES flag. */
export const isVisible = (data: Publishable): boolean => isPublic(data, SHOW_FIXTURES);
export const fixturesEnabled = SHOW_FIXTURES;
