import { getCanonicalSiteUrl } from '@/lib/canonical-site-url';
import { sendEmail } from '@/lib/email';
import { getLegalContactEmail } from '@/lib/legal-site';
import { juryHref } from './jury-url';
import { reviewCompletionSender } from './review-completion-notice';

const MAILBOX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

type Decision = 'APPROVED' | 'REJECTED';

/** A mail goes out only when the stored status really changed. */
export function shouldNotifySignupDecision(previous: string | null, next: Decision): boolean {
  return previous !== null && previous !== next;
}

function escapeAttribute(value: string): string {
  return value.replace(/[&<>"']/g, (char) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char
  ));
}

/** Absolute Jury login URL for mails (canonical host when configured, else hub `/jury/login`). */
export function signupDecisionLoginUrl(
  configuredOrigin: string | null | undefined = process.env.NEXT_PUBLIC_JURY_APP_URL,
): string {
  const href = juryHref('/login', undefined, configuredOrigin);
  if (href.startsWith('http://') || href.startsWith('https://')) return href;
  return new URL(href, `${getCanonicalSiteUrl()}/`).href;
}

/** Link-only message. The rejection reason is never put in a mail; it is shown after login. */
export function signupDecisionMessage(
  status: Decision,
  loginUrl: string,
): { subject: string; text: string; html: string } | null {
  let url: URL;
  try {
    url = new URL(loginUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null;
  const path = url.pathname.length > 1 && url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname;
  if (path !== '/login' && path !== '/jury/login') return null;
  const href = `${url.origin}${path}`;
  const safeHref = escapeAttribute(href);
  if (status === 'APPROVED') {
    return {
      subject: '가입이 승인됐어요',
      text: `가입이 승인됐어요. 로그인해서 조직을 만들어 보세요.\n${href}`,
      html: `<p>가입이 승인됐어요. 로그인해서 조직을 만들어 보세요.</p><p><a href="${safeHref}">로그인하기</a></p>`,
    };
  }
  return {
    subject: '가입이 승인되지 않았어요',
    text: `가입이 승인되지 않았어요. 자세한 안내는 로그인 후 확인할 수 있어요.\n${href}`,
    html: `<p>가입이 승인되지 않았어요. 자세한 안내는 로그인 후 확인할 수 있어요.</p><p><a href="${safeHref}">로그인하기</a></p>`,
  };
}

/** Best-effort notice to the applicant. A mail failure never changes the saved decision. */
export async function sendSignupDecisionNotice(input: {
  userId: string;
  status: Decision;
  previousStatus: string | null;
}): Promise<void> {
  if (!shouldNotifySignupDecision(input.previousStatus, input.status)) return;
  try {
    const { prisma } = await import('@/lib/prisma');
    const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { email: true } });
    const to = user?.email?.trim() ?? '';
    if (!MAILBOX.test(to)) return;
    const contact = getLegalContactEmail().trim();
    const from = reviewCompletionSender(contact);
    const message = signupDecisionMessage(input.status, signupDecisionLoginUrl());
    if (!from || !message || !MAILBOX.test(contact)) return;
    await sendEmail({ to, from, replyTo: contact, ...message });
  } catch {
    // The decision stays saved. Mail is a notice only.
  }
}
