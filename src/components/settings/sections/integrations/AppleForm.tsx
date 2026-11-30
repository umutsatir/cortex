import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useIntegrationStore } from '../../../../store/integrationStore';
import { useT } from '../../../../hooks/useT';
import { ERROR_COLOR } from '../../../../lib/colors';
import { SmallButton } from '../../controls/SmallButton';

const inputStyle = { background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text-1)' };
const focusAccent = (e: React.FocusEvent<HTMLElement>) => {
  e.currentTarget.style.borderColor = 'var(--accent)';
};
const blurBorder = (e: React.FocusEvent<HTMLElement>) => {
  e.currentTarget.style.borderColor = 'var(--border)';
};

/** iCloud sign-in (Apple ID + app-specific password); `fixedEmail` reconnects an existing account. */
export function AppleForm({ fixedEmail, onDone }: { fixedEmail?: string; onDone?: () => void }) {
  const { connectApple, connecting, connectError } = useIntegrationStore(
    useShallow((s) => ({
      connectApple: s.connectApple,
      connecting: s.connecting,
      connectError: s.connectErrorFor === 'apple' ? s.connectError : null,
    })),
  );
  const [email, setEmail] = useState(fixedEmail ?? '');
  const [password, setPassword] = useState('');
  const t = useT();
  const busy = connecting === 'apple';

  async function submit() {
    await connectApple(email, password);
    if (!useIntegrationStore.getState().connectError) onDone?.();
  }

  return (
    <div className="flex flex-col gap-3">
      {!fixedEmail && (
        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] text-(--text-3)">Apple ID</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@icloud.com"
            className="rounded-lg px-3 py-2 text-[13px] outline-none"
            style={inputStyle}
            onFocus={focusAccent}
            onBlur={blurBorder}
          />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] text-(--text-3)">{t('App-Specific Password')}</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="xxxx-xxxx-xxxx-xxxx"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && email && password && !busy) submit();
          }}
          className="rounded-lg px-3 py-2 text-[13px] outline-none"
          style={inputStyle}
          onFocus={focusAccent}
          onBlur={blurBorder}
        />
      </div>
      <p className="text-[11px] text-(--text-4)">
        {t('Generate an app-specific password at')} <span className="text-(--accent-hover)">appleid.apple.com</span> →{' '}
        {t('Sign-In and Security → App-Specific Passwords.')}
      </p>
      {connectError && (
        <p className="text-[11px]" style={{ color: ERROR_COLOR }}>
          {t(connectError)}
        </p>
      )}
      <SmallButton primary onClick={submit} disabled={busy || !email || !password}>
        {busy ? t('Connecting…') : t('Connect')}
      </SmallButton>
    </div>
  );
}
