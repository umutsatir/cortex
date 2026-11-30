// Draggable ids: a task's own id, or prefixed for the copies shown in the timebox
// ("tb::<id>") and the Eisenhower matrix ("eis::<id>").

/** The task id behind a draggable id. */
export function taskIdFromDragId(dragId: string): string {
  return dragId.startsWith('tb::') ? dragId.slice(4)
       : dragId.startsWith('eis::') ? dragId.slice(5)
       : dragId;
}
