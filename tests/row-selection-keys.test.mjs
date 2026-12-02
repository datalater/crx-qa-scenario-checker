import { moveRowSelection, rowAfterDeletion } from '../modules/row-selection-keys.js';
import { assertDeepEqual, assertEqual, test } from './lib/test-runner.mjs';

// Rows 3 and 5 are hidden by a filter, so the arrows skip over them.
const order = [0, 1, 2, 4, 6];
const at = (focus, selected = [focus], anchor = focus) => ({ selected: new Set(selected), anchor, focus });
const shown = selection => [...selection.selected].sort((a, b) => a - b);

test('an arrow moves the selection to the next row shown', () => {
    assertDeepEqual(shown(moveRowSelection(at(1), 1, {}, order)), [2]);
    assertDeepEqual(shown(moveRowSelection(at(2), 1, {}, order)), [4], 'hidden rows are skipped');
    assertDeepEqual(shown(moveRowSelection(at(4), -1, {}, order)), [2]);
});

test('an arrow at either end leaves the selection alone', () => {
    assertEqual(moveRowSelection(at(0), -1, {}, order), null);
    assertEqual(moveRowSelection(at(6), 1, {}, order), null);
    assertEqual(moveRowSelection(at(1), 1, {}, []), null);
});

test('moving without extending collapses a range to one row', () => {
    const range = { selected: new Set([1, 2, 4]), anchor: 1, focus: 4 };
    const next = moveRowSelection(range, 1, {}, order);
    assertDeepEqual(shown(next), [6]);
    assertEqual(next.anchor, 6);
});

test('extending grows the range from the anchor, in either direction', () => {
    let selection = at(2);
    selection = moveRowSelection(selection, 1, { extend: true }, order);
    assertDeepEqual(shown(selection), [2, 4]);
    selection = moveRowSelection(selection, 1, { extend: true }, order);
    assertDeepEqual(shown(selection), [2, 4, 6]);
    assertEqual(selection.anchor, 2, 'the anchor stays where the range began');

    // Coming back shrinks it again, since the anchor has not moved.
    selection = moveRowSelection(selection, -1, { extend: true }, order);
    assertDeepEqual(shown(selection), [2, 4]);
    selection = moveRowSelection(selection, -1, { extend: true }, order);
    assertDeepEqual(shown(selection), [2]);
    selection = moveRowSelection(selection, -1, { extend: true }, order);
    assertDeepEqual(shown(selection), [1, 2], 'and then past it, the other way');
});

test('a focus that is no longer shown falls back to the last selected row', () => {
    const stale = { selected: new Set([1, 2]), anchor: 1, focus: 99 };
    assertDeepEqual(shown(moveRowSelection(stale, 1, {}, order)), [4]);
});

test('with nothing selected an arrow starts at the edge it points at', () => {
    assertDeepEqual(shown(moveRowSelection(null, 1, {}, order)), [0]);
    assertDeepEqual(shown(moveRowSelection({ selected: new Set() }, -1, {}, order)), [6]);
});

test('after deleting rows the one that moved up is selected', () => {
    assertEqual(rowAfterDeletion([2], 5), 2);
    assertEqual(rowAfterDeletion([4, 2], 4), 2, 'the first deleted position');
    assertEqual(rowAfterDeletion([4], 4), 3, 'at the end, the last row left');
    assertEqual(rowAfterDeletion([0], 0), null, 'nothing left to select');
});
