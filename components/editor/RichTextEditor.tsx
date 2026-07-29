"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { NoFormStyle } from "antd/es/form/context";
import { useEffect } from "react";
import { editorExtensions } from "./extensions";
import EditorToolbar from "./EditorToolbar";
import type { RichTextEditorProps } from "./types";

export default function RichTextEditor({
  value = "",
  onChange,
  readOnly = false,
  minHeight = 360,
  centerImages = false,
}: RichTextEditorProps) {
  const editorHeight = minHeight * 2;

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: editorExtensions,
    content: value || "",
    editorProps: {
      attributes: {
        class: "notice-editor-content",
      },
    },
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if ((value || "") !== current) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  return (
    <div
      className={`notice-editor ${readOnly ? "read-only" : ""} ${
        centerImages ? "center-images" : ""
      }`}
      style={readOnly ? undefined : { height: editorHeight }}
    >
      {!readOnly && (
        <NoFormStyle status>
          <EditorToolbar editor={editor} />
        </NoFormStyle>
      )}

      <div
        className={`notice-editor-body ${readOnly ? "read-only" : ""}`}
        style={readOnly ? { minHeight } : undefined}
      >
        <EditorContent editor={editor} />
      </div>

      <style jsx global>{`
        .notice-editor {
          width: 100%;
          display: flex;
          flex-direction: column;
        }

        .notice-editor:not(.read-only) {
          min-height: 280px;
        }

        .notice-editor .notice-editor-body {
          border: 1px solid #edf0f2;
          border-top: none;
          border-radius: 0 0 12px 12px;
          background: #fff;
          padding: 22px 28px;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .notice-editor:not(.read-only) .notice-editor-body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
        }

        .notice-editor .notice-editor-body.read-only {
          border-top: 1px solid #edf0f2;
          border-radius: 12px;
        }

        .notice-editor .notice-editor-body:focus-within {
          border-color: #1677ff;
          box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.12);
        }

        .notice-editor-content {
          min-height: 100%;
          outline: none;
          font-size: 14px;
          line-height: 1.75;
          color: #1f1f1f;
          word-break: break-word;
        }

        .notice-editor-content h1 {
          font-size: 30px;
          line-height: 1.3;
          font-weight: 700;
          margin: 0 0 16px;
        }

        .notice-editor-content h2 {
          font-size: 24px;
          line-height: 1.35;
          font-weight: 700;
          margin: 0 0 14px;
        }

        .notice-editor-content h3 {
          font-size: 20px;
          line-height: 1.4;
          font-weight: 700;
          margin: 0 0 12px;
        }

        .notice-editor-content p {
          margin: 0 0 12px;
        }

        .notice-editor-content code {
          background: #f5f5f5;
          border: 1px solid #e8e8e8;
          border-radius: 6px;
          padding: 2px 6px;
          font-size: 13px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        }

        .notice-editor-content pre {
          background: #141414;
          color: #f5f5f5;
          border-radius: 10px;
          padding: 14px 16px;
          margin: 16px 0;
          overflow-x: auto;
        }

        .notice-editor-content pre code {
          background: transparent;
          border: none;
          padding: 0;
          color: inherit;
        }

        .notice-editor-content img {
          max-width: 100%;
          height: auto;
          border-radius: 10px;
          margin: 12px 0;
          vertical-align: top;
        }

        .notice-editor-content img[data-size="small"] {
          width: min(280px, 100%);
        }

        .notice-editor-content img[data-size="medium"] {
          width: min(480px, 100%);
        }

        .notice-editor-content img[data-size="large"] {
          width: min(720px, 100%);
        }

        .notice-editor-content img[data-size="full"],
        .notice-editor-content img:not([data-size]) {
          width: 100%;
        }

        .notice-editor-content img[data-layout="half"] {
          display: inline-block;
          width: calc(50% - 8px);
          margin: 8px 8px 8px 0;
        }

        .notice-editor-content img[data-layout="half"] + img[data-layout="half"] {
          margin-right: 0;
        }

        .notice-editor.center-images .notice-editor-content img {
          display: block;
          margin: 12px auto;
        }

        .notice-editor.center-images .notice-editor-content img[data-layout="half"] {
          width: min(480px, 100%);
          margin: 12px auto;
        }

        .notice-editor-content .ProseMirror-selectednode {
          outline: 2px solid #1677ff;
          outline-offset: 3px;
        }

        @media (max-width: 640px) {
          .notice-editor-content img[data-layout="half"] {
            display: block;
            width: 100%;
            margin: 12px 0;
          }
        }

        .notice-editor-content a {
          color: #004190;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .notice-editor-content p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          color: #bfbfbf;
          pointer-events: none;
          float: left;
          height: 0;
        }
      `}</style>
    </div>
  );
}
