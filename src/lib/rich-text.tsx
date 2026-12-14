import type { ReactNode } from "react";

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const key = `${keyPrefix}-${index++}`;
    if (match[1]) parts.push(<strong key={key}>{match[1]}</strong>);
    else if (match[2]) parts.push(<em key={key}>{match[2]}</em>);
    else if (match[3]) parts.push(<code key={key}>{match[3]}</code>);
    else if (match[4] && match[5] && /^(?:https?:\/\/|mailto:)[^\s]+$/i.test(match[5])) {
      parts.push(<a href={match[5]} key={key} rel="noreferrer" target="_blank">{match[4]}</a>);
    } else parts.push(match[0]);
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

export function RichTextContent({ content, className = "" }: { content: string; className?: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) {
      index++;
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const Heading = heading[1].length === 1 ? "h2" : "h3";
      blocks.push(<Heading key={`heading-${index}`}>{renderInline(heading[2], `heading-${index}`)}</Heading>);
      index++;
      continue;
    }

    const listMatch = /^\s*([-*]|\d+[.)])\s+/.exec(lines[index]);
    if (listMatch) {
      const ordered = /^\d/.test(listMatch[1]);
      const items: ReactNode[] = [];
      while (index < lines.length) {
        const item = /^\s*([-*]|\d+[.)])\s+(.+)$/.exec(lines[index]);
        if (!item || /^\d/.test(item[1]) !== ordered) break;
        items.push(<li key={`list-${index}`}>{renderInline(item[2], `list-${index}`)}</li>);
        index++;
      }
      blocks.push(ordered ? <ol key={`ordered-${index}`}>{items}</ol> : <ul key={`unordered-${index}`}>{items}</ul>);
      continue;
    }

    const paragraph: ReactNode[] = [];
    while (index < lines.length && lines[index].trim() && !/^(?:#{1,3}\s+|\s*[-*]\s+|\s*\d+[.)]\s+)/.test(lines[index])) {
      if (paragraph.length) paragraph.push(<br key={`break-${index}`} />);
      paragraph.push(...renderInline(lines[index], `paragraph-${index}`));
      index++;
    }
    blocks.push(<p key={`paragraph-${index}`}>{paragraph}</p>);
  }

  return <div className={`rich-text-content ${className}`.trim()}>{blocks}</div>;
}
