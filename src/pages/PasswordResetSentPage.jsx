import { useEffect, useState } from 'react';
import { USE_MOCKS, authApi } from '../api';
import { Button, Icon } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import styles from './AuthShell.module.css';

const DEFAULT_RETRY_SECONDS = 60;

export function PasswordResetSentPage() {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const email = (params.get('email') || '').trim();
  const rawRetry = Number(params.get('retry'));
  const initialRetry =
    Number.isFinite(rawRetry) && rawRetry > 0 ? rawRetry : DEFAULT_RETRY_SECONDS;

  const [secondsLeft, setSecondsLeft] = useState(initialRetry);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSecondsLeft(initialRetry);
  }, [initialRetry]);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;

    const intervalId = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(intervalId);
  }, [secondsLeft > 0]);

  async function handleResend() {
    if (!email || secondsLeft > 0 || resending) return;
    setError('');
    setResending(true);
    try {
      const res = await authApi.requestPasswordReset(email);
      const nextRetry = Number(res?.retry_after_seconds);
      setSecondsLeft(
        Number.isFinite(nextRetry) && nextRetry > 0
          ? nextRetry
          : DEFAULT_RETRY_SECONDS,
      );
    } catch (err) {
      setError(err?.message || 'Не удалось отправить письмо повторно');
    } finally {
      setResending(false);
    }
  }

  function handleOpenMockReset() {
    if (!USE_MOCKS || !email) return;
    navigate(
      `/reset-password?token=mock_reset_token&email=${encodeURIComponent(email)}`,
    );
  }

  const emailNode =
    email && USE_MOCKS ? (
      <button
        type="button"
        className={styles.inlineLinkBtn}
        onClick={handleOpenMockReset}
      >
        {email}
      </button>
    ) : (
      email
    );

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <div className={styles.titleBlock}>
          <div className={styles.headerRow}>
            <button
              type="button"
              className={styles.backBtn}
              aria-label="Назад к вводу почты"
              onClick={() => navigate('/forgot-password')}
            >
              <Icon name="arrow-left" size={24} />
            </button>
            <h1 className={styles.title}>Проверьте почту</h1>
          </div>
          <p className={styles.subtitle}>
            {email ? (
              <>Отправили ссылку для восстановления на {emailNode}.</>
            ) : (
              'Отправили ссылку для восстановления на указанную почту.'
            )}
          </p>
        </div>

        <div className={styles.infoCard}>
          <h2 className={styles.infoTitle}>Письма нет?</h2>
          <p className={styles.infoText}>
            Проверьте папку «Спам» или попробуйте отправить его повторно.
          </p>
        </div>

        {error && (
          <div className={styles.errorCard} role="alert">
            <span className={styles.errorTitle}>Ошибка отправки</span>
            <span className={styles.errorText}>{error}</span>
          </div>
        )}

        <Button
          type="button"
          variant="secondary"
          disabled={!email || secondsLeft > 0}
          loading={resending}
          onClick={handleResend}
        >
          {secondsLeft > 0
            ? `Отправить повторно (${secondsLeft} с)`
            : 'Отправить повторно'}
        </Button>
      </div>

      <footer className={styles.footer}>ladno · личный учёт долгов</footer>
    </div>
  );
}
