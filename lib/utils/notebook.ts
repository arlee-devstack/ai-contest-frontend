// lib/utils/notebook.ts
export function buildNotebookUrl(params: {
  contestSlug: string;
  teamId: number;
}) {
  const baseUrl = process.env.NEXT_PUBLIC_KUBEFLOW_BASE_URL;

  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_KUBEFLOW_BASE_URL is not set");
  }

  const namespace = params.contestSlug + "-t" + params.teamId;
  const notebookName = "nb-" + params.contestSlug + "-t" + params.teamId;
  const normalizedBaseUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;

  return {
    namespace,
    notebookName,
    url: normalizedBaseUrl + "/notebook/" + namespace + "/" + notebookName + "/lab",
  };
}
