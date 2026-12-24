// The shapes of the content. The build fills them from the files in content/.

export type Theme = 'dark' | 'light';
export type Track = 'now' | 'later';
export type Level = 1 | 2 | 3;

export type Config = {
  name: string;
  description: string;
  base: string;
  default_theme: Theme;
  lessons_per_week: number;
  fresh_look_days: number;
  reading_speed: number;
  moved: Record<string, string>;
};

export type Area = {
  id: string;
  name: string;
  about: string;
  colour: Record<Theme, string>;
  icon: string;
};

export type Related = { to: string; word: string; why: string };

export type Topic = {
  id: string;
  title: string;
  short: string;
  hint?: string;
  also: string[];
  area: string;
  level: Level;
  track: Track;
  status: 'coming' | 'ready';
  origin: 'inbox' | 'bridge';
  needs: string[];
  related: Related[];
  place: [number, number];
  checked?: string;
  added?: string;
};

export type Term = {
  id: string;
  name: string;
  also: string[];
  meaning: string;
  topic?: string;
};

/** Everything a page needs to know about the content. */
export type Site = {
  config: Config;
  areas: Area[];
  topics: Topic[];
  terms: Term[];
  /** Reading time in minutes, for every lesson that is ready. */
  minutes: Map<string, number>;
};

export const LEVEL_NAMES: Record<Level, string> = {
  1: 'First steps',
  2: 'Daily work',
  3: 'Senior view',
};
