// lib/utils/notebook.ts
export function buildNotebookUrl(params: {
  contestSlug: string;
  teamId: number;
}) {
  const baseUrl = process.env.NEXT_PUBLIC_KUBEFLOW_BASE_URL;

  if (!baseUrl) {
    throw new Error("NEXT_KUBEFLOW_BASE_URL is not set");
  }

  const name = `nb-${params.contestSlug}-t${params.teamId}`;
  const normalizedBaseUrl = baseUrl.replace(/\/$/, "");

  return {
    namespace: name,
    notebookName: name,
    url: `${normalizedBaseUrl}/notebook/${name}/${name}/lab`,
  };
}