/**
 * Moving the row selection with the keyboard, the way a document editor moves
 * a block selection.
 *
 * A selection has an anchor (the end that stays put while the range grows)
 * and a focus (the end the arrow keys move). `order` lists the rows as they
 * are displayed, so a filtered-out row is simply not in it.
 */

/** The row the arrows move from: the focus, else the nearest selected row. */
function currentFocus(selection, order) {
    const { focus, selected } = selection || {};
    if (order.includes(focus)) return focus;
    const inOrder = order.filter(index => selected?.has(index));
    return inOrder.length ? inOrder[inOrder.length - 1] : null;
}

/**
 * The selection after an arrow key. `direction` is -1 for up and 1 for down;
 * `extend` grows the range from the anchor instead of moving one row.
 * Returns null when there is nowhere to go, so the caller can leave the
 * selection as it is.
 */
export function moveRowSelection(selection, direction, { extend = false } = {}, order = []) {
    if (order.length === 0) return null;
    const from = currentFocus(selection, order);
    if (from === null) {
        // Nothing to move from: start at the edge the key points at.
        const start = direction > 0 ? order[0] : order[order.length - 1];
        return { selected: new Set([start]), anchor: start, focus: start };
    }
    const next = order[order.indexOf(from) + direction];
    if (next === undefined) return null;

    if (!extend) return { selected: new Set([next]), anchor: next, focus: next };

    const anchor = order.includes(selection?.anchor) ? selection.anchor : from;
    const fromIndex = order.indexOf(anchor);
    const toIndex = order.indexOf(next);
    const range = order.slice(Math.min(fromIndex, toIndex), Math.max(fromIndex, toIndex) + 1);
    return { selected: new Set(range), anchor, focus: next };
}

/**
 * Which row to select after deleting `removed` rows: the row that moved up
 * into the first deleted position, else the last row left. Null when the
 * table is empty afterwards.
 */
export function rowAfterDeletion(removed, remainingCount) {
    if (remainingCount <= 0) return null;
    const first = Math.min(...removed);
    return Math.min(first, remainingCount - 1);
}
