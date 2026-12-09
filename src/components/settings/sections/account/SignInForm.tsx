import { useState } from 'react';
import { isEmail, readCode, type OAuthProvider } from '../../../../lib/account';
import { useAccountStore } from '../../../../store/accountStore';
import { useAccountAction } from '../../../../hooks/useAccountAction';
import { useT } from '../../../../hooks/useT';
import { SmallButton } from '../../controls/SmallButton';

const INPUT =
  'w-full rounded-lg px-3 py-2 text-[13px] outline-none bg-(--surface-2) border border-(--border) text-(--text-1) focus:border-(--accent)';

/** Sign in with Apple, Google, or a code sent by email. */
export function SignInForm() {
  const t = useT();
  const { busy, run } = useAccountAction();
  const [email, setEmail] = useState('');
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const account = () => useAccountStore.getState();

  const browser = (provider: OAuthProvider) => run(provider, () => account().signInWith(provider));
  const send = async () => {
    if (await run('email', () => account().sendCode(email))) setCodeSentTo(email.trim());
  };
  const verify = (digits: string) => codeSentTo && run('code', () => account().verifyCode(codeSentTo, digits));
  const digits = readCode(code);

  return (
    <div className="flex flex-col gap-3 py-3">
      <div className="flex gap-2">
        {(['apple', 'google'] as const).map((provider) => (
          <SmallButton key={provider} onClick={() => void browser(provider)} disabled={busy !== null}>
            {busy === provider
              ? t('Waiting for the browser…')
              : t(provider === 'apple' ? 'Continue with Apple' : 'Continue with Google')}
          </SmallButton>
        ))}
        {(busy === 'apple' || busy === 'google') && (
          <SmallButton onClick={() => account().cancelSignIn()}>{t('Cancel')}</SmallButton>
        )}
      </div>

      {codeSentTo === null ? (
        <div className="flex gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && isEmail(email) && !busy && void send()}
            placeholder={t('Email')}
            aria-label={t('Email')}
            className={INPUT}
          />
          <SmallButton onClick={() => void send()} disabled={!isEmail(email) || busy !== null}>
            {busy === 'email' ? t('Sending…') : t('Email me a code')}
          </SmallButton>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] text-(--text-4)">
            {t('We emailed {email}. Open the link on this Mac, or type the code.').replace('{email}', codeSentTo)}
          </p>
          <div className="flex gap-2">
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && digits && !busy && void verify(digits)}
              placeholder={t('Code')}
              aria-label={t('Code')}
              className={INPUT}
            />
            <SmallButton primary onClick={() => digits && void verify(digits)} disabled={!digits || busy !== null}>
              {busy === 'code' ? t('Signing in…') : t('Sign in')}
            </SmallButton>
          </div>
          <button
            onClick={() => {
              setCodeSentTo(null);
              setCode('');
            }}
            className="self-start text-[11px] text-(--accent-hover) hover:underline"
          >
            {t('Use another email')}
          </button>
        </div>
      )}
    </div>
  );
}
