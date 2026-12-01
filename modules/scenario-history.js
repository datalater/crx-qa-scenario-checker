/**
 * Undo and redo for one scenario file.
 *
 * A scenario is one JSON document, so a step is the whole text before a
 * change. The Table Editor and the JSON editor write to the same document,
 * and so they share one history: undoing past a change made in the JSON
 * editor takes that change back rather than losing it.
 *
 * What counts as one step is up to the caller, through `label` and `merge`:
 *   - an action (delete rows, mark a verdict) records one step
 *   - typing records one step per cell, by passing the same `merge` key
 *     while the caret stays in that cell
 *   - the JSON editor passes a key that changes when typing pauses
 */

const DEFAULT_LIMIT = 100;

export function createScenarioHistory({ limit = DEFAULT_LIMIT } = {}) {
    let past = [];
    let future = [];
    let present = null;
    let lastMerge = null;

    /** Starts over from `text`, the state of a newly opened file. */
    function reset(text) {
        past = [];
        future = [];
        present = typeof text === 'string' ? text : null;
        lastMerge = null;
    }

    /**
     * Records the change that turns the known text into `text`. `merge`
     * folds this change into the previous one when both carry the same key,
     * so a run of keystrokes in one cell undoes in a single step.
     */
    function record(text, { label = '', merge = null } = {}) {
        if (typeof text !== 'string' || text === present) return;
        if (present === null) {
            present = text;
            return;
        }
        const merged = merge !== null && merge === lastMerge && past.length > 0;
        if (!merged) {
            past.push({ text: present, label });
            if (past.length > limit) past.shift();
        }
        // A new change makes the undone ones unreachable, as everywhere else.
        future = [];
        present = text;
        lastMerge = merge;
    }

    /** Ends any run of merged changes, so the next one starts a step. */
    function breakMerge() {
        lastMerge = null;
    }

    function step(from, to) {
        if (from.length === 0) return null;
        const entry = from.pop();
        to.push({ text: present, label: entry.label });
        present = entry.text;
        lastMerge = null;
        return { text: entry.text, label: entry.label };
    }

    /** The text to go back to, with the label of the change undone, or null. */
    function undo() {
        return step(past, future);
    }

    function redo() {
        return step(future, past);
    }

    return {
        reset,
        record,
        breakMerge,
        undo,
        redo,
        canUndo: () => past.length > 0,
        canRedo: () => future.length > 0,
        getPresent: () => present
    };
}
