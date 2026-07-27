"use client";

import { Editor, useEditorState } from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Code,
  SquareTerminal,
  Undo2,
  Redo2,
  ImagePlus,
  Columns2,
  Link as LinkIcon,
  List,
  ListOrdered,
  ChevronDown,
  Unlink,
  BookmarkPlus,
  Trash2,
} from "lucide-react";
import { Button, Select, Space, Tooltip } from "antd";
import { useRef } from "react";
import { apiFetchClient } from "@/lib/api/apiFetch.client";
import type { EditorImageLayout, EditorImageSize } from "./imageExtension";
import { uploadEditorImage } from "./editorImageUpload";
import { isDeletableMediaSelection } from "./mediaDeleteExtension";

type Props = {
  editor: Editor | null;
};

type HeadingOption = "paragraph" | "h1" | "h2" | "h3";

type ToolbarState = {
  headingValue: HeadingOption;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  code: boolean;
  codeBlock: boolean;
  link: boolean;
  bulletList: boolean;
  orderedList: boolean;
  image: boolean;
  imageSize: EditorImageSize;
  imageLayout: EditorImageLayout;
  deletableMedia: boolean;
  canUndo: boolean;
  canRedo: boolean;
};

const emptyToolbarState: ToolbarState = {
  headingValue: "paragraph",
  bold: false,
  italic: false,
  underline: false,
  code: false,
  codeBlock: false,
  link: false,
  bulletList: false,
  orderedList: false,
  image: false,
  imageSize: "full",
  imageLayout: "block",
  deletableMedia: false,
  canUndo: false,
  canRedo: false,
};

function normalizeUrl(url: string) {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^(https?:|mailto:|tel:|#|\/)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

type LinkPreviewResponse = {
  url: string;
  title: string;
  description: string;
  image_url: string | null;
  site_name: string;
};

async function getLinkPreview(url: string) {
  return apiFetchClient<LinkPreviewResponse>("/api/link-preview", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

function IconButton({
  title,
  active = false,
  disabled = false,
  onClick,
  icon,
}: {
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <Tooltip title={title}>
      <Button
        type="default"
        disabled={disabled}
        onClick={onClick}
        style={{
          width: 30,
          height: 30,
          padding: 0,
          borderRadius: 8,
          color: active ? "#ffffff" : "#1f1f1f",
          background: active ? "#004190" : "transparent",
          borderColor: active ? "#004190" : "transparent",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "none",
          lineHeight: 1,
        }}
      >
        <span
          style={{
            color: active ? "#ffffff" : "#1f1f1f",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 16,
            height: 16,
            lineHeight: 1,
          }}
        >
          {icon}
        </span>
      </Button>
    </Tooltip>
  );
}

export default function EditorToolbar({ editor }: Props) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const toolbarState =
    useEditorState({
      editor,
      selector: ({ editor }) => {
        if (!editor) return emptyToolbarState;

        const headingValue: HeadingOption = editor.isActive("heading", { level: 1 })
          ? "h1"
          : editor.isActive("heading", { level: 2 })
            ? "h2"
            : editor.isActive("heading", { level: 3 })
              ? "h3"
              : "paragraph";

        const imageAttributes = editor.getAttributes("image") as {
          size?: EditorImageSize;
          layout?: EditorImageLayout;
        };

        return {
          headingValue,
          bold: editor.isActive("bold"),
          italic: editor.isActive("italic"),
          underline: editor.isActive("underline"),
          code: editor.isActive("code"),
          codeBlock: editor.isActive("codeBlock"),
          link: editor.isActive("link"),
          bulletList: editor.isActive("bulletList"),
          orderedList: editor.isActive("orderedList"),
          image: editor.isActive("image"),
          imageSize: imageAttributes.size ?? "full",
          imageLayout: imageAttributes.layout ?? "block",
          deletableMedia: isDeletableMediaSelection(editor.state.selection),
          canUndo: editor.can().chain().focus().undo().run(),
          canRedo: editor.can().chain().focus().redo().run(),
        };
      },
    }) ?? emptyToolbarState;

  if (!editor) return null;

  const insertImage = async (file: File) => {
    try {
      const uploaded = await uploadEditorImage(file);
      editor.chain().focus().setImage({
        src: uploaded.url,
        alt: file.name,
        size: "full",
        layout: "block",
      } as Parameters<typeof editor.commands.setImage>[0]).run();
    } catch (error) {
      console.error(error);
      alert("이미지 업로드 중 오류가 발생했습니다.");
    }
  };

  const handleLink = () => {
    const currentHref = editor.getAttributes("link").href as string | undefined;
    const rawUrl = window.prompt("링크 URL을 입력하세요.", currentHref ?? "https://");

    if (rawUrl === null) return;

    const href = normalizeUrl(rawUrl);
    if (!href) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    if (editor.state.selection.empty) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: href,
          marks: [
            {
              type: "link",
              attrs: { href, target: "_blank", rel: "noopener noreferrer" },
            },
          ],
        })
        .run();
      return;
    }

    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href, target: "_blank", rel: "noopener noreferrer" })
      .run();
  };

  const handleLinkBookmark = async () => {
    const rawUrl = window.prompt("북마크로 만들 URL을 입력하세요.", "https://");
    if (rawUrl === null) return;

    const href = normalizeUrl(rawUrl);
    if (!href) return;

    try {
      const preview = await getLinkPreview(href);
      editor
        .chain()
        .focus()
        .setLinkBookmark({
          href: preview.url,
          title: preview.title,
          description: preview.description,
          imageUrl: preview.image_url,
          siteName: preview.site_name,
        })
        .run();
    } catch (error) {
      console.error(error);
      window.alert(
        error instanceof Error ? error.message : "링크 정보를 불러오지 못했습니다."
      );
    }
  };

  const handleImageSizeChange = (size: EditorImageSize) => {
    editor.chain().focus().updateAttributes("image", { size }).run();
  };

  const toggleHalfImageLayout = () => {
    const nextLayout: EditorImageLayout =
      toolbarState.imageLayout === "half" ? "block" : "half";
    editor.chain().focus().updateAttributes("image", { layout: nextLayout }).run();
  };

  const handleHeadingChange = (value: HeadingOption) => {
    const chain = editor.chain().focus();

    if (value === "paragraph") {
      chain.setParagraph().run();
      return;
    }

    if (value === "h1") {
      chain.toggleHeading({ level: 1 }).run();
      return;
    }

    if (value === "h2") {
      chain.toggleHeading({ level: 2 }).run();
      return;
    }

    if (value === "h3") {
      chain.toggleHeading({ level: 3 }).run();
    }
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        flexWrap: "wrap",
        padding: "8px 12px",
        border: "1px solid #edf0f2",
        borderBottom: 0,
        borderRadius: "12px 12px 0 0",
        background: "#fbfbfc",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          flexWrap: "wrap",
        }}
      >
        <Select
          value={toolbarState.headingValue}
          onChange={handleHeadingChange}
          suffixIcon={<ChevronDown size={16} />}
          size="middle"
          style={{ width: 112 }}
          options={[
            { label: "일반", value: "paragraph" },
            { label: "H1", value: "h1" },
            { label: "H2", value: "h2" },
            { label: "H3", value: "h3" },
          ]}
        />

        <Space size={4}>
          <IconButton
            title="굵게"
            active={toolbarState.bold}
            onClick={() => editor.chain().focus().toggleBold().run()}
            icon={<Bold size={15} />}
          />

          <IconButton
            title="기울임"
            active={toolbarState.italic}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            icon={<Italic size={15} />}
          />

          <IconButton
            title="밑줄"
            active={toolbarState.underline}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            icon={<UnderlineIcon size={15} />}
          />
        </Space>

        <div
          style={{
            width: 1,
            height: 20,
            background: "#edf0f2",
            margin: "0 2px",
          }}
        />

        <Space size={4}>
          <IconButton
            title="인라인 코드"
            active={toolbarState.code}
            onClick={() => editor.chain().focus().toggleCode().run()}
            icon={<Code size={15} />}
          />

          <IconButton
            title="코드 블록"
            active={toolbarState.codeBlock}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            icon={<SquareTerminal size={15} />}
          />

          <IconButton
            title="링크"
            active={toolbarState.link}
            onClick={handleLink}
            icon={<LinkIcon size={15} />}
          />

          <IconButton
            title="링크 해제"
            disabled={!toolbarState.link}
            onClick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}
            icon={<Unlink size={15} />}
          />
        </Space>

        <div
          style={{
            width: 1,
            height: 20,
            background: "#edf0f2",
            margin: "0 2px",
          }}
        />

        <Space size={4}>
          <IconButton
            title="글머리 목록"
            active={toolbarState.bulletList}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            icon={<List size={15} />}
          />

          <IconButton
            title="번호 목록"
            active={toolbarState.orderedList}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            icon={<ListOrdered size={15} />}
          />

          <IconButton
            title="이미지 첨부 (클립보드 붙여넣기 지원)"
            onClick={() => imageInputRef.current?.click()}
            icon={<ImagePlus size={15} />}
          />

          <IconButton
            title="북마크 카드 삽입"
            onClick={() => void handleLinkBookmark()}
            icon={<BookmarkPlus size={15} />}
          />

          {toolbarState.deletableMedia ? (
            <IconButton
              title="선택한 카드 삭제"
              onClick={() => editor.chain().focus().deleteSelection().run()}
              icon={<Trash2 size={15} />}
            />
          ) : null}

          {toolbarState.image ? (
            <>
              <Select<EditorImageSize>
                value={toolbarState.imageSize}
                onChange={handleImageSizeChange}
                size="middle"
                style={{ width: 92 }}
                options={[
                  { label: "작게", value: "small" },
                  { label: "보통", value: "medium" },
                  { label: "크게", value: "large" },
                  { label: "가득", value: "full" },
                ]}
              />
              <IconButton
                title="이미지 2열 배치"
                active={toolbarState.imageLayout === "half"}
                onClick={toggleHalfImageLayout}
                icon={<Columns2 size={15} />}
              />
            </>
          ) : null}
        </Space>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          marginLeft: "auto",
        }}
      >
        <IconButton
          title="뒤로가기"
          disabled={!toolbarState.canUndo}
          onClick={() => editor.chain().focus().undo().run()}
          icon={<Undo2 size={15} />}
        />

        <IconButton
          title="앞으로가기"
          disabled={!toolbarState.canRedo}
          onClick={() => editor.chain().focus().redo().run()}
          icon={<Redo2 size={15} />}
        />
      </div>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const input = e.currentTarget;
          const file = input.files?.[0];
          if (!file) return;

          try {
            await insertImage(file);
          } finally {
            input.value = "";
          }
        }}
      />

    </div>
  );
}
