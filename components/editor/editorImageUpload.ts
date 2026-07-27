import { apiFetchClient } from "@/lib/api/apiFetch.client";

export type EditorUploadResponse = {
  url: string;
  key: string;
  filename: string;
  content_type: string;
  size: number;
};

export async function uploadEditorImage(file: File): Promise<EditorUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return apiFetchClient<EditorUploadResponse>("/api/uploads/editor-image", {
    method: "POST",
    body: formData,
  });
}
