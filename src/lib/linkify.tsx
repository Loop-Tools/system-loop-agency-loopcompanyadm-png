import React from "react";

const URL_REGEX = /(?:https?:\/\/|www\.)[^\s<>'")\]]+/gi;

/**
 * Takes plain text and returns JSX with URLs transformed into clickable <a> tags.
 * Links are styled with #b870fc color and underline, open in new tab.
 */
export function linkifyText(text: string): React.ReactNode {
  if (!text) return text;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const regex = new RegExp(URL_REGEX.source, "gi");

  while ((match = regex.exec(text)) !== null) {
    // Add text before the match
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    let url = match[0];
    // Clean trailing punctuation that's likely not part of the URL
    const trailingPunct = /[.,;:!?)]+$/.exec(url);
    if (trailingPunct) {
      url = url.slice(0, -trailingPunct[0].length);
    }

    const href = url.startsWith("www.") ? `https://${url}` : url;
    let domain: string;
    try {
      domain = new URL(href).hostname;
    } catch {
      domain = url;
    }

    parts.push(
      <a
        key={`link-${match.index}`}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:opacity-80 transition-opacity"
        style={{ color: "#b870fc" }}
        title={domain}
      >
        {url}
      </a>
    );

    lastIndex = match.index + url.length;
    // Adjust regex lastIndex in case we trimmed trailing punctuation
    regex.lastIndex = lastIndex;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? <>{parts}</> : text;
}

const MENTION_REGEX = /@([\w\u00C0-\u024F][\w\u00C0-\u024F\s]*?)(?=\s|$|[^\w\u00C0-\u024F\s])/g;

/**
 * Highlights @mentions in text with purple styling, then linkifies URLs.
 * Use this for rendering comments and chat messages.
 */
export function renderTextWithMentions(text: string): React.ReactNode {
  if (!text) return text;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const regex = new RegExp(MENTION_REGEX.source, "g");

  while ((match = regex.exec(text)) !== null) {
    // Add text before mention (with linkify)
    if (match.index > lastIndex) {
      parts.push(<React.Fragment key={`t-${lastIndex}`}>{linkifyText(text.slice(lastIndex, match.index))}</React.Fragment>);
    }

    parts.push(
      <span
        key={`m-${match.index}`}
        className="font-semibold px-0.5 rounded"
        style={{ color: "#b870fc", background: "rgba(184,112,252,0.1)" }}
      >
        @{match[1].trim()}
      </span>
    );

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(<React.Fragment key={`t-${lastIndex}`}>{linkifyText(text.slice(lastIndex))}</React.Fragment>);
  }

  return parts.length > 0 ? <>{parts}</> : linkifyText(text);
}
