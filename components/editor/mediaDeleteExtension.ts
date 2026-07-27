import { Extension, type Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey } from "@tiptap/pm/state";

const DELETABLE_MEDIA_NODES = new Set(["linkBookmark", "youtube"]);

function isDeletableMediaNode(
  node: ProseMirrorNode | null
): node is ProseMirrorNode {
  return node !== null && DELETABLE_MEDIA_NODES.has(node.type.name);
}

export function isDeletableMediaSelection(selection: unknown) {
  return (
    selection instanceof NodeSelection &&
    isDeletableMediaNode(selection.node)
  );
}

function deleteAdjacentMedia(editor: Editor, direction: "backward" | "forward") {
  const { state, view } = editor;
  const { selection } = state;

  if (isDeletableMediaSelection(selection)) {
    view.dispatch(state.tr.deleteSelection().scrollIntoView());
    return true;
  }
  if (!selection.empty) return false;

  let position = selection.from;

  while (position >= 0 && position <= state.doc.content.size) {
    const resolved = state.doc.resolve(position);
    const adjacent =
      direction === "backward" ? resolved.nodeBefore : resolved.nodeAfter;

    if (isDeletableMediaNode(adjacent)) {
      const from =
        direction === "backward" ? position - adjacent.nodeSize : position;
      const to =
        direction === "backward" ? position : position + adjacent.nodeSize;
      view.dispatch(state.tr.delete(from, to).scrollIntoView());
      return true;
    }

    if (resolved.depth === 0) break;

    if (direction === "backward") {
      if (resolved.parentOffset !== 0) break;
      position = resolved.before(resolved.depth);
    } else {
      if (resolved.parentOffset !== resolved.parent.content.size) break;
      position = resolved.after(resolved.depth);
    }
  }

  return false;
}

export const MediaDelete = Extension.create({
  name: "mediaDelete",
  priority: 1000,

  addKeyboardShortcuts() {
    return {
      Backspace: () => deleteAdjacentMedia(this.editor, "backward"),
      Delete: () => deleteAdjacentMedia(this.editor, "forward"),
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("selectDeletableMedia"),
        props: {
          handleClickOn(view, _pos, node, nodePos, event, direct) {
            if (!direct || !isDeletableMediaNode(node)) return false;

            event.preventDefault();
            view.dispatch(
              view.state.tr.setSelection(
                NodeSelection.create(view.state.doc, nodePos)
              )
            );
            view.focus();
            return true;
          },
        },
      }),
    ];
  },
});
