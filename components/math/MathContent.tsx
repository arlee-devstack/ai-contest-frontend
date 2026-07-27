import katex from "katex";
import type { CSSProperties, ReactNode } from "react";

type MathContentProps = {
  children: string;
  className?: string;
  style?: CSSProperties;
};

function renderFormula(latex: string, displayMode: boolean, key: string) {
  try {
    const html = katex.renderToString(latex, {
      displayMode,
      throwOnError: true,
      strict: "warn",
      trust: false,
      maxExpand: 1000,
    });

    return (
      <span
        key={key}
        className={displayMode ? "math-content-block" : "math-content-inline"}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    return (
      <span key={key} className="math-content-error" title="올바르지 않은 LaTeX 수식입니다.">
        {displayMode ? `\\[${latex}\\]` : `\\(${latex}\\)`}
      </span>
    );
  }
}

export default function MathContent({ children, className, style }: MathContentProps) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  const mathDelimiterPattern = /\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g;
  while ((match = mathDelimiterPattern.exec(children)) !== null) {
    if (match.index > cursor) parts.push(children.slice(cursor, match.index));

    const displayMode = match[1] !== undefined;
    parts.push(
      renderFormula(
        displayMode ? match[1] : match[2],
        displayMode,
        `math-${match.index}`
      )
    );
    cursor = match.index + match[0].length;
  }

  if (cursor < children.length) parts.push(children.slice(cursor));

  return (
    <span className={className} style={{ whiteSpace: "pre-wrap", ...style }}>
      {parts}
    </span>
  );
}
