export function Logo({ compact = false }) {
  const boxSize = compact ? 36 : 40;
  const markWidth = compact ? 29 : 32;
  const markHeight = compact ? 28 : 31;

  return (
    <span
      role="img"
      aria-label="ladno"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        height: compact ? '40px' : '44px',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      <span
        style={{
          width: `${boxSize}px`,
          height: `${boxSize}px`,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <svg
          width={markWidth}
          height={markHeight}
          viewBox="0 0 31.9854 31.0706"
          fill="none"
          aria-hidden="true"
          style={{ display: 'block' }}
        >
          <path
            d="M25.0396 14.75C29.2063 18.9166 28.3729 25.1666 24.2063 28.5C19.6229 32.25 12.9563 31.8333 8.37293 27.6666L6.2896 25.5833L3.7896 28.0833C2.95626 28.9166 1.70626 28.5 1.49793 27.25L0.0395962 19.3333C-0.168737 18.0833 0.456263 17.4583 1.70626 17.6666L9.62293 19.125C10.8729 19.3333 11.2896 20.5833 10.4563 21.4166L8.37293 23.5L10.8729 26C13.3729 28.5 17.5396 28.5 20.0396 26C22.1229 23.9166 22.5396 21 20.4563 18.9166L25.0396 14.75Z"
            fill="var(--primary)"
          />
          <path
            d="M6.94592 16.3206C2.77925 12.1539 3.61259 5.90389 7.77925 2.57056C12.3626 -1.17944 19.0293 -0.762771 23.6126 3.40389L25.6959 5.48723L28.1959 2.98723C29.0293 2.15389 30.2793 2.57056 30.4876 3.82056L31.9459 11.7372C32.1543 12.9872 31.5293 13.6122 30.2793 13.4039L22.3626 11.9456C21.1126 11.7372 20.6959 10.4872 21.5293 9.65389L23.6126 7.57056L21.1126 5.07056C18.6126 2.57056 14.4459 2.57056 11.9459 5.07056C9.86259 7.15389 9.44592 10.0706 11.5293 12.1539L6.94592 16.3206Z"
            fill="var(--primary)"
          />
        </svg>
      </span>
      <span
        style={{
          fontSize: compact ? '28px' : '30px',
          fontWeight: 700,
          lineHeight: 1.3,
          color: 'var(--text)',
        }}
      >
        ladno
      </span>
    </span>
  );
}
