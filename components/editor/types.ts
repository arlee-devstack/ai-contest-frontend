export interface RichTextEditorProps {
  value?: string;
  onChange?: (html: string) => void; // ✅ optional로 변경
  readOnly?: boolean;
  minHeight?: number;
}