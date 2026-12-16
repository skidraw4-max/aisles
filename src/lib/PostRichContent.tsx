import Image from 'next/image';
import type { ReactNode } from 'react';
import { isTrustedMediaUrl } from '@/lib/r2-url';
import { isVideoUrl } from '@/lib/post-media-urls';

type Segment =
  | { type: 'text'; value: string }
  | { type: 'embed'; alt: string; url: string; raw: string };

const MD_MEDIA = /!\[([^\]]*)\]\(([^)\s]+)\)/g;

function splitContentWithEmbeds(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  const re = new RegExp(MD_MEDIA.source, 'g');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      out.push({ type: 'text', value: text.slice(last, m.index) });
    }
    out.push({ type: 'embed', alt: m[1], url: m[2], raw: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) {
    out.push({ type: 'text', value: text.slice(last) });
  }
  return out;
}

/** 제한적 인라인 마크다운: **bold** / __bold__ 만 React 노드로. XSS 없이 텍스트 노드만. */
export function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(\*\*|__)(.+?)\1/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    nodes.push(<strong key={`b-${key++}`}>{m[2]}</strong>);
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** 헤딩 줄(`## `)을 블록으로, 나머지는 인라인 볼드만 적용. */
export function renderPlainMarkdownBlocks(text: string, textClassName?: string): ReactNode[] {
  const lines = text.split('\n');
  const out: ReactNode[] = [];
  lines.forEach((line, i) => {
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    const body = heading ? heading[2] : line;
    const inline = renderInlineMarkdown(body);
    if (heading) {
      const level = Math.min(heading[1].length, 3);
      if (level <= 2) {
        out.push(
          <h2 key={`h-${i}`} className={textClassName} style={{ fontSize: '1.15em', fontWeight: 700 }}>
            {inline}
          </h2>
        );
      } else {
        out.push(
          <h3 key={`h-${i}`} className={textClassName} style={{ fontSize: '1.05em', fontWeight: 700 }}>
            {inline}
          </h3>
        );
      }
    } else {
      out.push(
        <span key={`t-${i}`} className={textClassName}>
          {inline}
          {i < lines.length - 1 ? '\n' : null}
        </span>
      );
    }
  });
  return out;
}

type Props = {
  text: string;
  className?: string;
  textClassName?: string;
  embedMediaClassName?: string;
};

/**
 * 본문의 `![alt](url)` 임베드 + 제한적 헤딩/볼드 렌더.
 * 신뢰 URL이 아니면 임베드 원문을 표시합니다.
 */
export function PostRichContent({ text, className, textClassName, embedMediaClassName }: Props) {
  if (!text.trim()) return null;
  const segments = splitContentWithEmbeds(text);

  return (
    <div className={className} style={{ whiteSpace: 'pre-wrap' }}>
      {segments.map((seg, i) => {
        if (seg.type === 'text') {
          return <span key={i}>{renderPlainMarkdownBlocks(seg.value, textClassName)}</span>;
        }
        if (!isTrustedMediaUrl(seg.url)) {
          return (
            <span key={i} className={textClassName}>
              {seg.raw}
            </span>
          );
        }
        if (isVideoUrl(seg.url)) {
          return (
            <video
              key={i}
              src={seg.url}
              controls
              playsInline
              preload="metadata"
              className={embedMediaClassName}
              aria-label={seg.alt || '본문 영상'}
            />
          );
        }
        return (
          <Image
            key={i}
            src={seg.url}
            alt={seg.alt || '본문 이미지'}
            className={embedMediaClassName}
            width={1200}
            height={675}
            sizes="(max-width: 960px) 100vw, 960px"
            style={{ width: '100%', height: 'auto' }}
          />
        );
      })}
    </div>
  );
}
