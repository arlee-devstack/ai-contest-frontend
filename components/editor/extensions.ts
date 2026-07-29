import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { RichEditorImage } from "./imageExtension";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Youtube from "@tiptap/extension-youtube";
import { TableKit } from "@tiptap/extension-table";
import { LinkBookmark } from "./linkBookmarkExtension";
import { ClipboardImagePaste } from "./clipboardImagePasteExtension";
import { MediaDelete } from "./mediaDeleteExtension";
import { MarkdownTablePaste } from "./markdownTablePasteExtension";

export const editorExtensions = [
  StarterKit.configure({
    heading: {
      levels: [1, 2, 3],
    },
  }),
  Underline,
  LinkBookmark,
  ClipboardImagePaste,
  MediaDelete,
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
  Youtube.configure({
    controls: true,
    nocookie: true,
    allowFullscreen: true,
    width: 720,
    height: 405,
    HTMLAttributes: {
      class: "editor-youtube",
      referrerpolicy: "strict-origin-when-cross-origin",
      allow:
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
    },
  }),
  TableKit.configure({
    table: {
      resizable: false,
    },
  }),
  MarkdownTablePaste,
  Placeholder.configure({
    placeholder: "내용을 입력하세요...",
    emptyEditorClass: "is-editor-empty",
  }),
];
