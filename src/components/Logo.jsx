export function Logo({ compact = false }) {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: compact ? '8px' : '10px',
        userSelect: 'none',
      }}
    >
      <svg
        width={compact ? 26 : 32}
        height={compact ? 26 : 32}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8.5 11.5C10.5 7.6 15.2 6 19.3 7.6C21.5 8.5 23.2 10.2 24 12.3"
          stroke="#29A9E0"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M25.5 7.8L24.5 13L19.4 12"
          stroke="#29A9E0"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M23.5 20.5C21.5 24.4 16.8 26 12.7 24.4C10.5 23.5 8.8 21.8 8 19.7"
          stroke="#29A9E0"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M6.5 24.2L7.5 19L12.6 20"
          stroke="#29A9E0"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{
          fontSize: compact ? '1.35rem' : '1.75rem',
          fontWeight: 800,
          letterSpacing: '-0.03em',
          color: 'var(--text)',
        }}
      >
        ladno
      </span>
    </div>
  );
}
