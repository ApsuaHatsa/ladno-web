import { useEffect, useRef, useState } from 'react';
import { Button } from './ui';

export function LoadMore({ load, onPage }) {
  const request = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => request.current?.abort(), []);

  async function handleClick() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    try {
      const page = await load(controller.signal);
      if (!controller.signal.aborted) onPage(page);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.message || 'Не удалось загрузить следующую страницу');
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return (
    <>
      {error && <span role="alert">{error}</span>}
      <Button variant="secondary" loading={loading} onClick={handleClick}>
        Показать ещё
      </Button>
    </>
  );
}
