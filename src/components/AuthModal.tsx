'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { signInWithOAuth } from '@/lib/capacitor-oauth';
import { getAuthCallbackSiteUrl, getPublicSiteUrl } from '@/lib/site-url';
import { isSafeRelativePath } from '@/lib/auth/auth-redirect';
import { withEmailFlowMarker } from '@/lib/auth/auth-callback-error';
import { syncPrismaUserWithAuth } from '@/lib/sync-prisma-user';
import { ACCOUNT_EMAIL_CONFLICT_MESSAGE, runProfileSync } from '@/lib/auth/account-email-conflict';
import { FORGOT_RETRY, juryForgotPasswordMessage } from '@/lib/auth/forgot-password-message';
import { juryLoginErrorMessage } from '@/lib/jury-product/jury-signup';
import { GoogleIcon } from '@/components/GoogleIcon';
import styles from './AuthModal.module.css';

const EMAIL_FIELD_HINT =
  '차후 알림 및 비밀번호 찾기등을 사용하시려면 유효한 이메일을 입력해 주세요.';

type Mode = 'login' | 'signup' | 'forgot';

type Props = {
  open: boolean;
  onClose: () => void;
  onAuthed: () => void;
  /** 모달이 열릴 때 선택할 탭 (기본: 로그인) */
  initialMode?: 'login' | 'signup';
  /** 로그인 페이지 URL 쿼리 등에서 넘기는 초기 안내 */
  initialNotice?: { type: 'ok' | 'err'; text: string } | null;
};

export function AuthModal({
  open,
  onClose,
  onAuthed,
  initialMode = 'login',
  initialNotice = null,
}: Props) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    if (initialNotice) {
      setMessage(initialNotice);
    } else {
      setMessage(null);
    }
  }, [open, initialMode, initialNotice]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const resetFeedback = () => setMessage(null);

  /** Profile sync: conflict => fixed message, stay in the modal (session is kept). Other failures keep the previous non-blocking behavior. */
  async function syncProfileOrReportConflict(accessToken: string): Promise<boolean> {
    const outcome = await runProfileSync(syncPrismaUserWithAuth, accessToken);
    if (outcome === 'conflict') {
      setMessage({ type: 'err', text: ACCOUNT_EMAIL_CONFLICT_MESSAGE });
      return false;
    }
    return true;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.session) throw new Error('세션을 받지 못했습니다.');
      if (!(await syncProfileOrReportConflict(data.session.access_token))) return;
      onAuthed();
      onClose();
    } catch (err: unknown) {
      setMessage({ type: 'err', text: juryLoginErrorMessage(err instanceof Error ? err['message'] : '') });
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    if (!username.trim()) {
      setMessage({ type: 'err', text: '닉네임을 입력해 주세요.' });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          username: username.trim(),
        }),
      });
      const raw = await res.text();
      let payload: { error?: string } = {};
      try {
        payload = raw ? JSON.parse(raw) : {};
      } catch {
        /* ignore */
      }

      const signupPayload = payload as { error?: string; code?: string };

      if (res.status === 503) {
        const supabase = createClient();
        const site = getPublicSiteUrl();
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: username.trim() },
            ...(site ? { emailRedirectTo: withEmailFlowMarker(`${site}/auth/callback`) } : {}),
          },
        });
        if (error) throw error;
        if (data.session) {
          if (!(await syncProfileOrReportConflict(data.session.access_token))) return;
          onAuthed();
          onClose();
          return;
        }
        setMessage({
          type: 'ok',
          text: '가입이 접수되었습니다. 로그인 화면에서 이메일과 비밀번호로 로그인해 주세요.',
        });
        return;
      }

      if (!res.ok) {
        throw new Error(signupPayload.error || '회원가입에 실패했습니다.');
      }

      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      if (!data.session) throw new Error('세션을 받지 못했습니다. 로그인 화면에서 다시 시도해 주세요.');
      if (!(await syncProfileOrReportConflict(data.session.access_token))) return;
      onAuthed();
      onClose();
    } catch (err: unknown) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : '회원가입에 실패했습니다.' });
    } finally {
      setLoading(false);
    }
  };

  /** Supabase `resetPasswordForEmail`: 입력한 이메일로만 복구 메일 발송(존재 여부는 응답에 드러내지 않는 것이 권장). */
  function buildOAuthCallbackUrl(): string {
    const base = getAuthCallbackSiteUrl().replace(/\/$/, '');
    const url = new URL('/auth/callback', `${base}/`);
    if (typeof window !== 'undefined' && window.location.pathname === '/login') {
      const next = new URLSearchParams(window.location.search).get('next');
      if (isSafeRelativePath(next)) {
        url.searchParams.set('next', next);
      }
    }
    return url.href;
  }

  const handleGoogleOAuth = async () => {
    resetFeedback();
    setLoading(true);
    try {
      const supabase = createClient();
      await signInWithOAuth(supabase, 'google', {
        redirectTo: buildOAuthCallbackUrl(),
        queryParams: { prompt: 'select_account' },
      });
    } catch (err: unknown) {
      setMessage({
        type: 'err',
        text: juryLoginErrorMessage(err instanceof Error ? err['message'] : 'Google 계정으로 진행할 수 없어요.'),
      });
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const raw = await res.text();
      let data: { code?: unknown; message?: unknown } = {};
      try {
        data = raw ? (JSON.parse(raw) as { code?: unknown; message?: unknown }) : {};
      } catch {
        data = {};
      }
      const text = juryForgotPasswordMessage(data.code, data.message);
      setMessage({ type: data.code === 'sent' ? 'ok' : 'err', text });
    } catch {
      setMessage({ type: 'err', text: FORGOT_RETRY });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.backdrop} role="presentation" onClick={onClose}>
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className={styles.head}>
          <h2 id="auth-modal-title" className={styles.title}>
            {mode === 'login' && '로그인'}
            {mode === 'signup' && '회원가입'}
            {mode === 'forgot' && '비밀번호 찾기'}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>

        {mode !== 'forgot' && (
          <div className={styles.tabs}>
            <button
              type="button"
              className={mode === 'login' ? styles.tabActive : styles.tab}
              onClick={() => {
                setMode('login');
                resetFeedback();
              }}
            >
              로그인
            </button>
            <button
              type="button"
              className={mode === 'signup' ? styles.tabActive : styles.tab}
              onClick={() => {
                setMode('signup');
                resetFeedback();
              }}
            >
              회원가입
            </button>
          </div>
        )}

        {message && (
          <p className={message.type === 'ok' ? styles.msgOk : styles.msgErr}>{message.text}</p>
        )}

        {mode === 'login' && (
          <form className={styles.form} onSubmit={handleLogin}>
            <button
              type="button"
              className={styles.googleBtn}
              onClick={() => void handleGoogleOAuth()}
              disabled={loading}
            >
              <GoogleIcon />
              Google로 로그인
            </button>
            <div className={styles.oauthDivider} role="separator" aria-label="또는">
              <span className={styles.oauthDividerLine} />
              <span className={styles.oauthDividerText}>또는</span>
              <span className={styles.oauthDividerLine} />
            </div>
            <label className={styles.label} htmlFor="auth-login-email">
              이메일
              <input
                id="auth-login-email"
                className={styles.input}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-describedby="auth-login-email-hint"
              />
            </label>
            <p id="auth-login-email-hint" className={styles.emailHint}>
              {EMAIL_FIELD_HINT}
            </p>
            <label className={styles.label} htmlFor="auth-login-password">
              비밀번호
              <input
                id="auth-login-password"
                className={styles.input}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <button type="button" className={styles.linkBtn} onClick={() => setMode('forgot')}>
              비밀번호를 잊으셨나요?
            </button>
            <button type="submit" className={styles.primary} disabled={loading}>
              {loading ? '처리 중…' : '로그인'}
            </button>
          </form>
        )}

        {mode === 'signup' && (
          <form className={styles.form} onSubmit={handleSignup}>
            <button
              type="button"
              className={styles.googleBtn}
              onClick={() => void handleGoogleOAuth()}
              disabled={loading}
            >
              <GoogleIcon />
              Google 계정으로 가입하기
            </button>
            <div className={styles.oauthDivider} role="separator" aria-label="또는">
              <span className={styles.oauthDividerLine} />
              <span className={styles.oauthDividerText}>또는</span>
              <span className={styles.oauthDividerLine} />
            </div>
            <label className={styles.label} htmlFor="auth-signup-username">
              닉네임
              <input
                id="auth-signup-username"
                className={styles.input}
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={2}
                maxLength={30}
              />
            </label>
            <label className={styles.label} htmlFor="auth-signup-email">
              이메일
              <input
                id="auth-signup-email"
                className={styles.input}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-describedby="auth-signup-email-hint"
              />
            </label>
            <p id="auth-signup-email-hint" className={styles.emailHint}>
              {EMAIL_FIELD_HINT}
            </p>
            <label className={styles.label} htmlFor="auth-signup-password">
              비밀번호
              <input
                id="auth-signup-password"
                className={styles.input}
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </label>
            <button type="submit" className={styles.primary} disabled={loading}>
              {loading ? '처리 중…' : '가입하기'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form className={styles.form} onSubmit={handleForgot}>
            <p className={styles.hint}>
              가입 시 사용한 이메일을 입력해 주세요. 해당 주소로만 비밀번호 변경 링크가 전송되며, 메일에 있는
              링크를 누르면 새 비밀번호를 설정할 수 있습니다.
            </p>
            <label className={styles.label} htmlFor="auth-forgot-email">
              이메일
              <input
                id="auth-forgot-email"
                className={styles.input}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-describedby="auth-forgot-email-hint"
              />
            </label>
            <p id="auth-forgot-email-hint" className={styles.emailHint}>
              {EMAIL_FIELD_HINT}
            </p>
            <button type="submit" className={styles.primary} disabled={loading}>
              {loading ? '전송 중…' : '비밀번호 변경 링크 보내기'}
            </button>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => {
                setMode('login');
                resetFeedback();
              }}
            >
              로그인으로 돌아가기
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
