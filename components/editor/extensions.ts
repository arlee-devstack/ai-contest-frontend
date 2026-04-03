import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";

export const editorExtensions = [
  StarterKit.configure({
    heading: {
      levels: [1, 2, 3],
    },
  }),
  Underline,
  Image.configure({
    inline: false,
    allowBase64: false,
    HTMLAttributes: {
      class: "editor-image",
    },
  }),
  Placeholder.configure({
    placeholder: "내용을 입력하세요...",
    emptyEditorClass: "is-editor-empty",
  }),
];