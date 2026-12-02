export default function BrandMark() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="20" y="15" width="60" height="75" rx="5" />
      <line x1="12" y1="28" x2="28" y2="28" className="home-page__brand-line" />
      <line x1="12" y1="50" x2="28" y2="50" className="home-page__brand-line" />
      <line x1="12" y1="72" x2="28" y2="72" className="home-page__brand-line" />
      <path d="M40 40 L65 40 M40 55 L60 55" strokeDasharray="2,3" strokeWidth="4" />
    </svg>
  )
}
