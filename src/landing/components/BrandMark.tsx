export default function BrandMark({
  inverted = false,
  active = false,
}: {
  inverted?: boolean
  active?: boolean
}) {
  return (
    <a href="/" className={`cd-brand ${inverted ? 'inverted' : ''} ${active ? 'active' : ''}`}>
      <svg
        className="cd-mark"
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="8"
          fill={inverted ? '#F5F4EE' : '#151614'}
        />
        <path
          d="M9 11h8l5 7-5 7H9"
          stroke={inverted ? '#151614' : '#F5F4EE'}
          strokeWidth="2.4"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          className="cd-mark-branch"
          d="M9 18h13"
          stroke="#E9431F"
          strokeWidth="2.4"
          strokeLinecap="square"
        />
        <path
          d="M25 10v16"
          stroke={inverted ? '#151614' : '#F5F4EE'}
          strokeWidth="2.6"
          strokeLinecap="square"
        />
        <circle className="cd-mark-node" cx="25" cy="18" r="2.6" fill="#E9431F" />
      </svg>
      <span className="cd-wordmark">contriDeck</span>
    </a>
  )
}
