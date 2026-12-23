/** صليب قبطي مرسوم SVG — من غير أي صورة، وبياخد لونه من currentColor. */
export default function CopticCross({
  size = 28,
  className = '',
  title,
}: {
  size?: number;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      className={`coptic-cross ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {/* العمود */}
        <path d="M24 6v36" />
        {/* العارضة */}
        <path d="M10 18h28" />
        {/* الأطراف المستديرة التلاتة */}
        <circle cx="24" cy="6" r="3.2" />
        <circle cx="10" cy="18" r="3.2" />
        <circle cx="38" cy="18" r="3.2" />
        {/* قاعدة الصليب */}
        <path d="M17 42h14" />
      </g>
      <circle cx="24" cy="18" r="2.4" fill="currentColor" opacity="0.85" />
    </svg>
  );
}
