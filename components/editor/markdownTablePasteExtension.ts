import { Extension, type JSONContent } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";

function splitTableRow(line: string) {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let cell = "";
  let escaped = false;

  for (const character of trimmed) {
    if (escaped) {
      cell += character;
      escaped = false;
    } else if (character === "\\") {
      escaped = true;
    } else if (character === "|") {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += character;
    }
  }

  cells.push(cell.trim());
  return cells;
}

function parseMarkdownTable(text: string): JSONContent | null {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return null;

  const header = splitTableRow(lines[0]);
  const separator = splitTableRow(lines[1]);
  if (
    header.length < 2 ||
    separator.length !== header.length ||
    !separator.every((cell) => /^:?-{3,}:?$/.test(cell))
  ) {
    return null;
  }

  const body = lines.slice(2).map(splitTableRow);
  if (body.some((row) => row.length !== header.length)) return null;

  const createCell = (text: string, type: "tableHeader" | "tableCell"): JSONContent => ({
    type,
    content: [
      {
        type: "paragraph",
        content: text ? [{ type: "text", text }] : undefined,
      },
    ],
  });

  return {
    type: "table",
    content: [
      {
        type: "tableRow",
        content: header.map((cell) => createCell(cell, "tableHeader")),
      },
      ...body.map((row) => ({
        type: "tableRow",
        content: row.map((cell) => createCell(cell, "tableCell")),
      })),
    ],
  };
}

export const MarkdownTablePaste = Extension.create({
  name: "markdownTablePaste",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          handlePaste: (_view, event) => {
            const text = event.clipboardData?.getData("text/plain");
            if (!text) return false;

            const table = parseMarkdownTable(text);
            if (!table) return false;

            return this.editor.chain().focus().insertContent(table).run();
          },
        },
      }),
    ];
  },
});
