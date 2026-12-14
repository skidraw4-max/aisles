import { getCanonicalSiteUrl } from '@/lib/canonical-site-url';
import { sendEmail } from '@/lib/email';
import { getLegalContactEmail } from '@/lib/legal-site';

const MAILBOX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function reviewCompletionMessage(resultUrl: string): { subject: string; text: string; html: string } | null {
  let url: URL;
  try {
    url = new URL(resultUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null;
  if (!/^\/jury\/reviews\/[A-Za-z0-9_-]+$/.test(url.pathname)) return null;
  const href = `${url.origin}${url.pathname}`;
  const safeHref = href.replace(/[&<>"']/g, (char) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char
  ));
  return {
    subject: '심사 결과가 준비됐어요',
    text: `심사 결과를 확인하세요.\n${href}`,
    html: `<p>심사 결과를 확인하세요.</p><p><a href="${safeHref}">결과 보기</a></p>`,
  };
}

export function reviewCompletionSender(contact: string): string | null {
  if (!MAILBOX.test(contact)) return null;
  return `AIsles Jury <${contact}>`;
}

/** Best-effort notice. A mail failure does not change the stored review. Skips reused results. */
export async function sendReviewCompletionNotice(input: {
  userId: string | null;
  reviewId: string;
  reused: boolean;
}): Promise<void> {
  if (input.reused || !input.userId || !/^[A-Za-z0-9_-]{1,128}$/.test(input.reviewId)) return;
  try {
    const { prisma } = await import('@/lib/prisma');
    const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { email: true } });
    const to = user?.email?.trim() ?? '';
    if (!MAILBOX.test(to)) return;
    const message = reviewCompletionMessage(`${getCanonicalSiteUrl()}/jury/reviews/${input.reviewId}`);
    const from = reviewCompletionSender(getLegalContactEmail());
    const replyTo = getLegalContactEmail().trim();
    if (!message || !from || !MAILBOX.test(replyTo)) return;
    await sendEmail({ to, from, replyTo, ...message });
  } catch {
    // The stored review stays. Mail is a notice only.
  }
}
