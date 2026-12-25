import { Fragment, type ReactNode } from "react";

/**
 * Renders the Markdown this repo writes: headings, paragraphs, lists, tables, fenced
 * code and quotes. The docs stay in one place and the site can't fall out of step.
 */
export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r/g, "").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  const takeWhile = (test: (line: string) => boolean) => {
    const start = i;
    while (i < lines.length && test(lines[i])) i++;
    return lines.slice(start, i);
  };

  while (i < lines.length) {
    const line = lines[i];
    const key = i;
    const heading = /^(#{1,3}) (.+)/.exec(line);

    if (!line.trim() || /^(=|-){3,}$/.test(line)) {
      i++;
    } else if (heading) {
      const Tag = (["h1", "h2", "h3"] as const)[heading[1].length - 1];
      blocks.push(
        <Tag key={key} id={slug(heading[2])}>
          {inline(heading[2])}
        </Tag>
      );
      i++;
    } else if (line.startsWith("```")) {
      i++;
      const code = takeWhile((l) => !l.startsWith("```"));
      i++;
      blocks.push(
        <pre key={key} tabIndex={0}>
          <code>{code.join("\n")}</code>
        </pre>
      );
    } else if (line.startsWith("|")) {
      const [head, , ...rows] = takeWhile((l) => l.startsWith("|")).map(cells);
      blocks.push(
        <div key={key} className="table-wrap" tabIndex={0}>
          <table>
            <thead>
              <tr>{head.map((cell, c) => <th key={c}>{inline(cell)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r}>{row.map((cell, c) => <td key={c}>{inline(cell)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    } else if (line.startsWith("> ")) {
      const quote = takeWhile((l) => l.startsWith(">")).map((l) => l.replace(/^> ?/, ""));
      blocks.push(<blockquote key={key}>{inline(quote.join(" "))}</blockquote>);
    } else if (LIST_ITEM.test(line)) {
      const Tag = /^\d/.test(line) ? "ol" : "ul";
      const items: string[] = [];
      for (const l of takeWhile((l) => LIST_ITEM.test(l) || /^ {2,}\S/.test(l))) {
        if (LIST_ITEM.test(l)) items.push(l.replace(LIST_ITEM, ""));
        else items[items.length - 1] += ` ${l.trim()}`;
      }
      blocks.push(
        <Tag key={key}>
          {items.map((item, n) => (
            <li key={n}>{inline(item)}</li>
          ))}
        </Tag>
      );
    } else {
      const text = takeWhile((l) => Boolean(l.trim()) && !/^(#|```|\||> |[-*] |\d+\. |={3,})/.test(l));
      if (!text.length) text.push(lines[i++]);
      blocks.push(<p key={key}>{inline(text.join(" "))}</p>);
    }
  }

  return <>{blocks}</>;
}

const LIST_ITEM = /^(?:[-*]|\d+\.) /;
const INLINE = /(`[^`]+`|\*\*.+?\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/;

function cells(row: string): string[] {
  return row.split("|").slice(1, -1).map((cell) => cell.trim());
}

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function inline(text: string): ReactNode {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**")) return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
    if (/^\*[^*]/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) return /^(https?:|#|\/|mailto:)/.test(link[2]) ? <a key={i} href={link[2]}>{link[1]}</a> : <Fragment key={i}>{link[1]}</Fragment>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
