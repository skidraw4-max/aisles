import { randomBytes } from 'crypto';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import {
  buildPasswordRecoveryPageUrlWithToken,
  getPasswordRecoveryRedirectToForServer,
} from '@/lib/site-url';
import { requestUrlOrigin } from '@/lib/auth/auth-redirect';
import {
  FORGOT_INVALID_EMAIL,
  FORGOT_RETRY,
  FORGOT_SENT,
  forgotPasswordFailure,
} from '@/lib/auth/forgot-password-message';
import { NextResponse } from 'next/server';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TOKEN_TTL_MS = 60 * 60 * 1000;

/**
 * 비밀번호 찾기: 브라우저 대신 서버에서 `resetPasswordForEmail` 호출.
 * Prisma에 등록된 유저는 `redirectTo`에 `/reset-password?token=...` 포함.
 * DB/토큰 테이블 오류 시에도 Supabase 메일 발송은 시도(토큰 없이 redirectTo 만 사용).
 */
export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ code: 'retry', message: FORGOT_RETRY }, { status: 400 });
    }

    const email =
      typeof body === 'object' && body !== null && 'email' in body && typeof (body as { email: unknown }).email === 'string'
        ? (body as { email: string }).email.trim()
        : '';

    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json({ code: 'invalid_email', message: FORGOT_INVALID_EMAIL }, { status: 400 });
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()) {
      return NextResponse.json({ code: 'retry', message: FORGOT_RETRY }, { status: 503 });
    }

    // Request origin is only used when it passes the auth origin allowlist (else canonical).
    const requestOrigin = requestUrlOrigin(request.url);
    let redirectTo = getPasswordRecoveryRedirectToForServer(requestOrigin);

    let prismaUser: { id: string; email: string } | null = null;
    try {
      prismaUser = await prisma.user.findFirst({
        where: { email: { equals: email, mode: 'insensitive' } },
        select: { id: true, email: true },
      });
    } catch (dbErr) {
      console.error('[api/auth/forgot-password] prisma user lookup failed:', dbErr);
    }

    if (prismaUser) {
      try {
        const token = randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);
        await prisma.passwordResetToken.create({
          data: {
            token,
            email: prismaUser.email,
            userId: prismaUser.id,
            expiresAt,
          },
        });
        redirectTo = buildPasswordRecoveryPageUrlWithToken(token, requestOrigin);
      } catch (tokenErr) {
        console.error(
          '[api/auth/forgot-password] PasswordResetToken 저장 실패(마이그레이션·DB 확인). reset-callback URL로 메일만 발송합니다:',
          tokenErr,
        );
      }
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

    if (error) {
      console.error('[api/auth/forgot-password]', { redirectTo, message: error.message });
      const failure = forgotPasswordFailure(error.message);
      return NextResponse.json({ code: failure.code, message: failure.message }, { status: failure.status });
    }

    return NextResponse.json({ code: 'sent', message: FORGOT_SENT });
  } catch (e) {
    console.error('[api/auth/forgot-password] unexpected:', e);
    return NextResponse.json({ code: 'retry', message: FORGOT_RETRY }, { status: 500 });
  }
}
