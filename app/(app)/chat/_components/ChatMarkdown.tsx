import type { ComponentProps, ElementType } from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";

/** Renders a markdown element as `Tag` with Pathwise styles, dropping the hast `node` prop. */
function styled<T extends ElementType>(Tag: T, className: string, extra?: Partial<ComponentProps<T>>) {
  function Styled(props: ComponentProps<T> & ExtraProps) {
    const rest: Record<string, unknown> = { ...props };
    delete rest.node;
    const Element = Tag as ElementType;
    return <Element className={className} {...extra} {...rest} />;
  }
  return Styled;
}

// Agent replies are markdown. Raw HTML in them is dropped (`skipHtml`), and
// links open in a new tab.
const components: Components = {
  p: styled("p", "my-2 first:mt-0 last:mb-0"),
  ul: styled("ul", "my-2 list-disc space-y-1 pl-5"),
  ol: styled("ol", "my-2 list-decimal space-y-1 pl-5"),
  li: styled("li", "pl-1"),
  strong: styled("strong", "font-semibold"),
  h1: styled("h3", "mt-3 mb-1 font-semibold first:mt-0"),
  h2: styled("h3", "mt-3 mb-1 font-semibold first:mt-0"),
  h3: styled("h4", "mt-3 mb-1 font-semibold first:mt-0"),
  h4: styled("h4", "mt-3 mb-1 font-semibold first:mt-0"),
  a: styled("a", "font-medium text-primary underline-offset-2 hover:underline", {
    target: "_blank",
    rel: "noreferrer",
  }),
  blockquote: styled("blockquote", "my-2 border-l-2 border-primary/40 pl-3 text-muted-foreground"),
  code: styled("code", "rounded-md bg-muted px-1 py-0.5 font-mono text-[0.9em]"),
  pre: styled(
    "pre",
    "my-2 overflow-x-auto rounded-xl border border-border bg-card p-3 text-xs [&_code]:bg-transparent [&_code]:p-0",
  ),
  table: styled("table", "my-2 block w-full overflow-x-auto border-collapse text-sm"),
  th: styled("th", "border-b border-border-strong px-2 py-1 text-left font-semibold"),
  td: styled("td", "border-b border-border px-2 py-1"),
  hr: styled("hr", "my-3 border-border"),
};

export function ChatMarkdown({ text }: { text: string }) {
  return (
    <div className="leading-6">
      <Markdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
        {text}
      </Markdown>
    </div>
  );
}
