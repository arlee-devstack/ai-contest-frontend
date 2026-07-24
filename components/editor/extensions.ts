import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { RichEditorImage } from "./imageExtension";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";

export const editorExtensions = [
  StarterKit.configure({
    heading: {
      levels: [1, 2, 3],
    },
  }),
  Underline,
  RichEditorImage.configure({
    inline: false,
    allowBase64: false,
    HTMLAttributes: {
      class: "editor-image",
    },
  }),
  Link.configure({
    openOnClick: false,
    autolink: true,
    linkOnPaste: true,
    HTMLAttributes: {
      target: "_blank",
      rel: "noopener noreferrer",
    },
  }),
  Placeholder.configure({
    placeholder: "내용을 입력하세요...",
    emptyEditorClass: "is-editor-empty",
  }),
];
