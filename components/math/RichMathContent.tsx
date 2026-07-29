import katex from "katex";
import { escapeHtml } from "@/components/editor/htmlContent";

type Props = {
  content: string;
  className?: string;
};

const MATH_PATTERN = /\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g;
const IMPLICIT_MATH_PATTERN =
  /([A-Za-z][A-Za-z0-9_]*(?:\([^()\n]*\))?\s*[∼~≈≤≥≠]\s*[A-Za-z0-9][A-Za-z0-9_]*(?:\([^()\n]*\))?)/g;

function decodeFormulaEntities(value: string) {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

function normalizeMathSymbols(value: string) {
  return value
    .replaceAll("∼", String.raw`\sim `)
    .replaceAll("≈", String.raw`\approx `)
    .replaceAll("≤", String.raw`\le `)
    .replaceAll("≥", String.raw`\ge `)
    .replaceAll("≠", String.raw`\ne `)
    .replaceAll("~", String.raw`\sim `);
}

function renderFormula(source: string, formula: string, displayMode: boolean) {
  try {
    return katex.renderToString(formula, {
      displayMode,
      throwOnError: true,
      strict: "warn",
      trust: false,
      maxExpand: 1000,
    });
  } catch {
    return `<span class="math-content-error" title="올바르지 않은 LaTeX 수식입니다.">${source}</span>`;
  }
}

function renderImplicitMath(value: string) {
  return value.replace(IMPLICIT_MATH_PATTERN, (source) =>
    renderFormula(source, normalizeMathSymbols(decodeFormulaEntities(source)), false)
  );
}

function renderMathText(value: string) {
  const parts: string[] = [];
  let cursor = 0;

  for (const match of value.matchAll(MATH_PATTERN)) {
    const index = match.index;
    parts.push(renderImplicitMath(value.slice(cursor, index)));

    const displayMode = match[1] !== undefined;
    const formula = decodeFormulaEntities(
      (displayMode ? match[1] : match[2]) ?? ""
    );
    parts.push(renderFormula(match[0], formula, displayMode));
    cursor = index + match[0].length;
  }

  parts.push(renderImplicitMath(value.slice(cursor)));
  return parts.join("");
}

function renderRichMath(content: string) {
  const hasHtml = /<\/?[a-z][^>]*>/i.test(content);
  const html = hasHtml ? content : escapeHtml(content).replaceAll("\n", "<br />");
  let ignoredTagDepth = 0;

  return html
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (!part.startsWith("<")) {
        return ignoredTagDepth > 0 ? part : renderMathText(part);
      }

      if (/^<(pre|code)\b/i.test(part)) ignoredTagDepth += 1;
      if (/^<\/(pre|code)\b/i.test(part)) ignoredTagDepth = Math.max(0, ignoredTagDepth - 1);
      return part;
    })
    .join("");
}

export default function RichMathContent({ content, className = "" }: Props) {
  return (
    <div
      className={`rich-math-content notice-editor-content ${className}`}
      dangerouslySetInnerHTML={{ __html: renderRichMath(content) }}
    />
  );
}
