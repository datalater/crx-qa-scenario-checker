import { createScenarioHistory } from '../modules/scenario-history.js';
import { assertDeepEqual, assertEqual, test } from './lib/test-runner.mjs';

const started = (text = 'a') => {
    const history = createScenarioHistory();
    history.reset(text);
    return history;
};

test('undo walks back through the changes, redo forward again', () => {
    const history = started('a');
    history.record('b', { label: '행 삭제' });
    history.record('c', { label: '행 복제' });

    assertDeepEqual(history.undo(), { text: 'b', label: '행 복제' });
    assertEqual(history.getPresent(), 'b');
    assertDeepEqual(history.undo(), { text: 'a', label: '행 삭제' });
    assertEqual(history.canUndo(), false);
    assertEqual(history.undo(), null);

    assertDeepEqual(history.redo(), { text: 'b', label: '행 삭제' });
    assertDeepEqual(history.redo(), { text: 'c', label: '행 복제' });
    assertEqual(history.redo(), null);
});

test('a change after an undo makes the undone ones unreachable', () => {
    const history = started('a');
    history.record('b');
    history.undo();
    assertEqual(history.canRedo(), true);
    history.record('z');
    assertEqual(history.canRedo(), false);
    assertDeepEqual(history.undo(), { text: 'a', label: '' });
});

test('changes sharing a merge key undo as one step', () => {
    const history = started('');
    'abc'.split('').forEach((_, index) => history.record('abc'.slice(0, index + 1), { merge: 'cell-1' }));
    assertEqual(history.getPresent(), 'abc');
    assertDeepEqual(history.undo(), { text: '', label: '' });
    assertEqual(history.canUndo(), false);
});

test('another key, or a break, starts a new step', () => {
    const history = started('');
    history.record('a', { merge: 'cell-1' });
    history.record('ab', { merge: 'cell-1' });
    history.record('abc', { merge: 'cell-2' });
    assertEqual(history.undo().text, 'ab');
    assertEqual(history.undo().text, '');

    const broken = started('');
    broken.record('a', { merge: 'cell-1' });
    broken.breakMerge();
    broken.record('ab', { merge: 'cell-1' });
    assertEqual(broken.undo().text, 'a');
});

test('an action between keystrokes is never merged into them', () => {
    const history = started('');
    history.record('a', { merge: 'cell-1' });
    history.record('a!', { label: '행 복제' });
    history.record('a!b', { merge: 'cell-1' });
    assertEqual(history.undo().text, 'a!');
    assertEqual(history.undo().text, 'a');
    assertEqual(history.undo().text, '');
});

test('text that did not change records nothing', () => {
    const history = started('a');
    history.record('a');
    history.record(undefined);
    assertEqual(history.canUndo(), false);
});

test('the first text of a file is the state to come back to, not a step', () => {
    const history = createScenarioHistory();
    history.record('first');
    assertEqual(history.canUndo(), false);
    history.record('second');
    assertDeepEqual(history.undo(), { text: 'first', label: '' });
});

test('opening another file starts over', () => {
    const history = started('a');
    history.record('b');
    history.reset('other');
    assertEqual(history.canUndo(), false);
    assertEqual(history.canRedo(), false);
    assertEqual(history.getPresent(), 'other');
});

test('history is bounded, dropping the oldest steps', () => {
    const history = createScenarioHistory({ limit: 3 });
    history.reset('0');
    ['1', '2', '3', '4'].forEach(text => history.record(text));
    assertDeepEqual(['3', '2', '1'].map(() => history.undo().text), ['3', '2', '1']);
    assertEqual(history.canUndo(), false, 'the oldest step fell off');
});
