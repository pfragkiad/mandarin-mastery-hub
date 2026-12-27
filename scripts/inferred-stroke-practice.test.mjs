/** Validate the generated assets through the real Hanzi Writer renderer/quiz.
 * Feeds the recorded transformed medians into native matching in Trace and Recall;
 * no forced acceptance or replacement quiz implementation is used. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
const { default: HanziWriter } = await import('hanzi-writer');
const index = JSON.parse(readFileSync('public/data/inferred-stroke-orders.json', 'utf8'));
let rounds = 0;
for (const record of Object.values(index.records)) {
  const data = JSON.parse(readFileSync(`public${record.geometry.file}`, 'utf8'));
  for (const mode of ['trace', 'recall']) {
    const target = document.createElement('div');
    document.body.append(target);
    let completed = false, mistakes = 0, accepted = 0;
    const writer = HanziWriter.create(target, record.glyph, {
      width: 300, height: 300, padding: 22,
      showCharacter: false, showOutline: mode === 'trace',
      strokeFadeDuration: 0, drawingFadeDuration: 0, strokeHighlightDuration: 0,
      charDataLoader: (_glyph, onLoad) => onLoad(data),
    });
    await writer.hideCharacter({ duration: 0 });
    assert(target.querySelector('svg'), `${record.recordId}: renderer did not mount`);
    await writer.quiz({
      showHintAfterMisses: false, markStrokeCorrectAfterMisses: false,
      highlightOnComplete: false,
      onMistake: () => { mistakes++; }, onCorrectStroke: () => { accepted++; },
      onComplete: () => { completed = true; },
    });
    assert.equal(writer._renderState.state.character.outline.opacity, mode === 'trace' ? 1 : 0);
    // Test the engine's own matcher rather than calling nextStroke/forcing success.
    const positioner = writer._positioner;
    const external = ([x, y]) => ({ x: x * positioner.scale + positioner.xOffset,
      y: positioner.height - positioner.yOffset - y * positioner.scale });
    for (const median of data.medians) {
      writer._quiz.startUserStroke(external(median[0]));
      for (const point of median.slice(1)) writer._quiz.continueUserStroke(external(point));
      writer._quiz.endUserStroke();
    }
    assert.equal(mistakes, 0, `${record.recordId}/${mode}: source strokes rejected`);
    assert.equal(accepted, data.strokes.length, `${record.recordId}/${mode}: incorrect accepted count`);
    assert(completed, `${record.recordId}/${mode}: native round did not complete`);
    writer.cancelQuiz();
    target.remove();
    rounds++;
  }
}
dom.window.close();
console.log(`Passed ${rounds} native Trace/Recall rounds for ${index.recordCount} extracted glyph forms.`);
