import { meta } from './bakery/meta.js';

export const games = [
  { ...meta, load: () => import('./bakery/game.js') },
];
