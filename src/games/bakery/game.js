import './game.css';
import { createApp } from './app.js';

export function mount(root, api) {
  let dev = null;
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(location.search);
    dev = params.get('bake') || params.get('bakery');
  }
  const app = createApp(root, { ...api, dev });
  return { destroy: () => app.destroy() };
}
