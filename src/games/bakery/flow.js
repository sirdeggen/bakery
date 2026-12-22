// Where the story goes next. Pure helpers over the save; screens call these and then app.go().
import { PUZZLE_LIST, BY_ID } from './rules/index.js';
import { CHAPTERS } from './data/story.js';

export const chapterPuzzles = (ch) => PUZZLE_LIST.filter((p) => p.ch === ch);
export const firstUnsolved = (save, ch) => chapterPuzzles(ch).find((p) => !save.solved[p.id]) || null;
export const chapterComplete = (save, ch) => chapterPuzzles(ch).every((p) => save.solved[p.id]);

export function setStory(app, patch) {
  Object.assign(app.save.story, patch);
  app.touch();
}

/** Open the screen the story stands at. */
export function resume(app) {
  const st = app.save.story;
  if (!st.started) return app.go('opening', {}, { from: null });
  const ch = st.ch;
  switch (st.at) {
    case 'opening': return app.go('opening', {}, { from: null });
    case 'intro': return app.go('beat', { ch }, { from: null });
    case 'puzzle': {
      // a puzzle she solved but has not yet left (the solved board is kept) opens as it was, with Next
      const keep = st.puzzle && (!app.save.solved[st.puzzle] || (app.save.run?.id === st.puzzle && app.save.run.done));
      const id = keep ? st.puzzle : firstUnsolved(app.save, ch)?.id;
      return id ? app.go('puzzle', { id }, { from: null }) : app.go('bake', { ch }, { from: null });
    }
    case 'bake': return app.go('bake', { ch }, { from: null });
    case 'choice':
    case 'mend': return app.go('choice', { ch }, { from: null });
    default: return app.go('rest', { ch }, { from: null });
  }
}

/** The puzzle after `id` in the story, or the end of the chapter. */
export function afterPuzzle(app, id) {
  const p = BY_ID[id];
  const next = firstUnsolved(app.save, p.ch);
  if (next) { setStory(app, { at: 'puzzle', puzzle: next.id }); return app.go('puzzle', { id: next.id }, { from: null }); }
  if (app.save.story.ch === p.ch && ['puzzle', 'intro'].includes(app.save.story.at)) {
    setStory(app, { at: 'bake', puzzle: null });
    return app.go('bake', { ch: p.ch }, { from: null });
  }
  return app.go('rest', { ch: app.save.story.ch }, { from: null });
}

export function nextChapter(app) {
  const ch = app.save.story.ch + 1;
  if (ch > 5) return app.go('book', {}, { from: { view: 'rest', params: { ch: 5 } } });
  setStory(app, { ch, at: 'intro', puzzle: null });
  return app.go('beat', { ch }, { from: null });
}

export const stepLabel = (save) => {
  const st = save.story;
  if (st.at === 'puzzle' && st.puzzle) return `Puzzle ${st.puzzle}`;
  return `Chapter ${st.ch}: ${CHAPTERS[st.ch]?.name || ''}`;
};
