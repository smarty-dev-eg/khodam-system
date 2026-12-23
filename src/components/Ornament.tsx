/** فاصل زخرفي قبطي: خطين ذهبيين وفص في النص. */
export default function Ornament({ className = '' }: { className?: string }) {
  return (
    <div className={`ornament ${className}`.trim()} aria-hidden="true">
      <span className="ornament-rule" />
      <svg width="14" height="14" viewBox="0 0 14 14" className="ornament-diamond">
        <path d="M7 0.8 13.2 7 7 13.2 0.8 7Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M7 4.2 9.8 7 7 9.8 4.2 7Z" fill="currentColor" opacity="0.55" />
      </svg>
      <span className="ornament-rule" />
    </div>
  );
}
