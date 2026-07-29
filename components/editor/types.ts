export interface RichTextEditorProps {
  value?: string;
  onChange?: (html: string) => void;
  readOnly?: boolean;
  minHeight?: number;
  centerImages?: boolean;
}
