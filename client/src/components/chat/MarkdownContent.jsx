import ReactMarkdown from "react-markdown";

// react-markdown does not run raw HTML, so AI output cannot inject scripts.
const make = (Tag, className) =>
  function MarkdownElement({ node, ...props }) { // eslint-disable-line no-unused-vars
    return <Tag className={className} {...props} />;
  };

function MarkdownLink({ node, href, children }) { // eslint-disable-line no-unused-vars
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-brand underline"
    >
      {children}
    </a>
  );
}

const components = {
  p: make("p", "my-2 leading-relaxed first:mt-0 last:mb-0"),
  ul: make("ul", "my-2 list-disc space-y-1 pl-5"),
  ol: make("ol", "my-2 list-decimal space-y-1 pl-5"),
  li: make("li", ""),
  h1: make("h3", "mb-1 mt-3 text-base font-bold"),
  h2: make("h3", "mb-1 mt-3 text-base font-bold"),
  h3: make("h4", "mb-1 mt-3 font-semibold"),
  blockquote: make("blockquote", "my-2 border-l-4 border-line pl-3 text-ink-soft"),
  hr: make("hr", "my-3 border-line"),
  pre: make(
    "pre",
    "my-2 overflow-x-auto rounded-xl bg-page p-3 text-xs leading-relaxed [&>code]:bg-transparent [&>code]:p-0"
  ),
  code: make("code", "rounded bg-page px-1.5 py-0.5 font-mono text-[0.85em]"),
  a: MarkdownLink,
};

export default function MarkdownContent({ children }) {
  return (
    <div className="break-words">
      <ReactMarkdown components={components}>{children}</ReactMarkdown>
    </div>
  );
}