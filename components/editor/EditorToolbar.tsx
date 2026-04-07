"use client";

import { Editor } from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Code,
  SquareTerminal,
  Undo2,
  Redo2,
  ImagePlus,
  List,
  ListOrdered,
  ChevronDown,
} from "lucide-react";
import { Button, Select, Space, Tooltip } from "antd";
import { useMemo, useRef } from "react";

type Props = {
  editor: Editor | null;
};

type HeadingOption = "paragraph" | "h1" | "h2" | "h3";

async function uploadEditorImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/uploads/editor-image", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error("이미지 업로드에 실패했습니다.");
  }

  const data = (await res.json()) as { url: string };
  return data.url;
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
        type={active ? "primary" : "default"}
        ghost={active}
        disabled={disabled}
        onClick={onClick}
        icon={icon}
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "none",
        }}
      />
    </Tooltip>
  );
}

export default function EditorToolbar({ editor }: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const headingValue = useMemo<HeadingOption>(() => {
    if (!editor) return "paragraph";
    if (editor.isActive("heading", { level: 1 })) return "h1";
    if (editor.isActive("heading", { level: 2 })) return "h2";
    if (editor.isActive("heading", { level: 3 })) return "h3";
    return "paragraph";
  }, [editor, editor?.state]);

  if (!editor) return null;

  const insertImage = async (file: File) => {
    try {
      const imageUrl = await uploadEditorImage(file);
      editor.chain().focus().setImage({ src: imageUrl, alt: file.name }).run();
    } catch (error) {
      console.error(error);
      alert("이미지 업로드 중 오류가 발생했습니다.");
    }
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
        gap: 12,
        flexWrap: "wrap",
        padding: 12,
        border: "1px solid #d9d9d9",
        borderBottom: 0,
        borderRadius: "12px 12px 0 0",
        background: "#fafafa",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <Select
          value={headingValue}
          onChange={handleHeadingChange}
          suffixIcon={<ChevronDown size={16} />}
          style={{ width: 130 }}
          options={[
            { label: "일반", value: "paragraph" },
            { label: "H1", value: "h1" },
            { label: "H2", value: "h2" },
            { label: "H3", value: "h3" },
          ]}
        />

        <Space size={8}>
          <IconButton
            title="굵게"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
            icon={<Bold size={16} />}
          />

          <IconButton
            title="기울임"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            icon={<Italic size={16} />}
          />

          <IconButton
            title="밑줄"
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            icon={<UnderlineIcon size={16} />}
          />
        </Space>

        <div
          style={{
            width: 1,
            height: 24,
            background: "#e5e7eb",
            margin: "0 4px",
          }}
        />

        <Space size={8}>
          <IconButton
            title="인라인 코드"
            active={editor.isActive("code")}
            onClick={() => editor.chain().focus().toggleCode().run()}
            icon={<Code size={16} />}
          />

          <IconButton
            title="코드 블록"
            active={editor.isActive("codeBlock")}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            icon={<SquareTerminal size={16} />}
          />
        </Space>

        <div
          style={{
            width: 1,
            height: 24,
            background: "#e5e7eb",
            margin: "0 4px",
          }}
        />

        <Space size={8}>
          <IconButton
            title="글머리 목록"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            icon={<List size={16} />}
          />

          <IconButton
            title="번호 목록"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            icon={<ListOrdered size={16} />}
          />

          <IconButton
            title="이미지 첨부"
            onClick={() => fileInputRef.current?.click()}
            icon={<ImagePlus size={16} />}
          />
        </Space>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginLeft: "auto",
        }}
      >
        <IconButton
          title="뒤로가기"
          disabled={!editor.can().chain().focus().undo().run()}
          onClick={() => editor.chain().focus().undo().run()}
          icon={<Undo2 size={16} />}
        />

        <IconButton
          title="앞으로가기"
          disabled={!editor.can().chain().focus().redo().run()}
          onClick={() => editor.chain().focus().redo().run()}
          icon={<Redo2 size={16} />}
        />
      </div>

      <input
        ref={fileInputRef}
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