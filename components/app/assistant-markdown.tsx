"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

const ALLOWED_ELEMENTS = new Set([
  "p",
  "strong",
  "em",
  "ul",
  "ol",
  "li",
  "br",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
]);

const components: Components = {
  p: ({ children }) => <p>{children}</p>,
  strong: ({ children }) => <strong>{children}</strong>,
  em: ({ children }) => <em>{children}</em>,
  ul: ({ children }) => <ul>{children}</ul>,
  ol: ({ children }) => <ol>{children}</ol>,
  li: ({ children }) => <li>{children}</li>,
  br: () => <br />,
  table: ({ children }) => (
    <div className="assistant-md-table-wrap">
      <table>{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead>{children}</thead>,
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr: ({ children }) => <tr>{children}</tr>,
  th: ({ children }) => <th>{children}</th>,
  td: ({ children }) => <td>{children}</td>,
  // Disallow everything else (headings, links, code, images, HTML)
  h1: () => null,
  h2: () => null,
  h3: () => null,
  h4: () => null,
  h5: () => null,
  h6: () => null,
  a: ({ children }) => <>{children}</>,
  code: ({ children }) => <>{children}</>,
  pre: ({ children }) => <>{children}</>,
  img: () => null,
  blockquote: ({ children }) => <p>{children}</p>,
  hr: () => null,
};

type AssistantMarkdownProps = {
  content: string;
};

export function AssistantMarkdown({ content }: AssistantMarkdownProps) {
  return (
    <div className="assistant-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={components}
        allowedElements={[...ALLOWED_ELEMENTS]}
        unwrapDisallowed
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
