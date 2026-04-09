"use client";

import Link from "next/link";
import { ExternalLink, Folder, FileText } from "lucide-react";
import {
  DRIVE_URL_GLOBAL_RE,
  driveInternalHref,
  parseDriveUrl,
} from "@/lib/driveUrl";

/**
 * Renders a single URL. If it's a rewritable Drive URL (file or folder in
 * the tenant's connected Drive), it links to the internal Drive browser
 * instead of drive.google.com. Google Docs/Sheets/Slides fall through as
 * external links.
 */
export function SmartDriveLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const parsed = parseDriveUrl(href);
  if (parsed) {
    const internal = driveInternalHref(parsed);
    const Icon = parsed.kind === "folder" ? Folder : FileText;
    return (
      <Link href={internal} className={className}>
        <Icon className="inline w-3.5 h-3.5 mr-1 -mt-0.5" />
        {children || href}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      <ExternalLink className="inline w-3.5 h-3.5 mr-1 -mt-0.5" />
      {children || href}
    </a>
  );
}

/**
 * Renders a block of free-form text with any Google Drive URLs inside
 * linkified. Non-Drive URLs are left as plain text (we don't do full
 * autolinking to keep the surface small). Drive URLs that parse become
 * internal `/dashboard/drive?...` links; non-parseable Drive URLs (Docs,
 * Sheets, Slides) become external links.
 */
export function SmartText({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  // Reset regex state — global regexes are stateful across calls.
  const re = new RegExp(DRIVE_URL_GLOBAL_RE.source, DRIVE_URL_GLOBAL_RE.flags);
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start));
    }
    parts.push(
      <SmartDriveLink
        key={`drv-${key++}`}
        href={match[0]}
        className="text-violet-600 hover:text-violet-700 hover:underline font-medium"
      />
    );
    lastIndex = end;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <span className={className}>{parts}</span>;
}
