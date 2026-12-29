/**
 * Cut-crystal figures for Gemstone's performance box: each digit is a chamfered block on a 30 × 40 grid, so it can carry
 * facets. Anything that is not a figure ("Scoring…") is set in the app's own font by the caller.
 */
const DIGITS: Readonly<Record<string, string>> = {
  "0": "M6 0H24L30 6V34L24 40H6L0 34V6ZM13 10L11 12V28L13 30H17L19 28V12L17 10Z",
  "1": "M6 0H19V30H26V40H2V30H8V12H2V5Z",
  "2": "M6 0H24L30 6V17L14 30H30V40H0V28L19 14V12L17 10H13L11 12V15H0V6Z",
  "3": "M6 0H24L30 6V16L26 20L30 24V34L24 40H6L0 34V26H11V28L13 30H17L19 28V26L17 24H11V16H17L19 14V12L17 10H13L11 12V14H0V6Z",
  "4": "M12 0H25V22H30V31H25V40H14V31H0V21ZM14 13L9 22H14Z",
  "5": "M0 0H29V10H11V14H24L30 20V34L24 40H6L0 34V27H11V28L13 30H17L19 28V25L17 23H0Z",
  "6": "M6 0H24L30 6V12H19L17 10H13L11 12V15H24L30 21V34L24 40H6L0 34V6ZM11 24V28L13 30H17L19 28V26L17 24Z",
  "7": "M0 0H30V10L18 40H6L17 10H0Z",
  "8": "M6 0H24L30 6V16L26 20L30 24V34L24 40H6L0 34V24L4 20L0 16V6ZM13 10L11 12V14L13 16H17L19 14V12L17 10ZM13 24L11 26V28L13 30H17L19 28V26L17 24Z",
  "9": "M24 40H6L0 34V28H11L13 30H17L19 28V25H6L0 19V6L6 0H24L30 6V34ZM19 16V12L17 10H13L11 12V14L13 16Z",
};
/** A digit's advance on the grid ("1" is narrower). */
const advance = (digit: string): number => (digit === "1" ? 30 : 34);

/** The figure as facets, centred on (x, y), `height` tall. Null when `text` holds anything but digits. */
export function FacetDigits({ text, x, y, height, id }: { text: string; x: number; y: number; height: number; id: string }) {
  if (!/^\d{1,4}$/.test(text)) return null;
  const k = height / 40;
  const d = [...text];
  const starts = d.map((_, i) => d.slice(0, i).reduce((t, digit) => t + advance(digit), 0));
  const total = d.reduce((t, digit) => t + advance(digit), 0) - 4;
  return (
    <g transform={`translate(${x - (total * k) / 2} ${y - height / 2}) scale(${k})`} aria-hidden="true">
      {d.map((digit, i) => (
        <g key={i} transform={`translate(${starts[i] ?? 0} 0)`}>
          <clipPath id={`${id}-${i}`}>
            <path d={DIGITS[digit] ?? ""} clipRule="evenodd" />
          </clipPath>
          <path d={DIGITS[digit] ?? ""} fillRule="evenodd" transform="translate(0 1.6)" className="gem-box__digit-under" />
          <path d={DIGITS[digit] ?? ""} fillRule="evenodd" fill={`url(#${id}-ice)`} />
          <g clipPath={`url(#${id}-${i})`}>
            <path d="M-2 8L12 2L32 14V-2H-2Z" fill="#ffffff" opacity=".5" />
            <path d="M16 0L32 -2V22L20 14Z" fill="#8f6fe6" opacity=".34" />
            <path d="M-2 14L14 10L32 20L10 24Z" fill="#7fd4ff" opacity=".42" />
            <path d="M-2 26L12 21L8 42H-2Z" fill="#ffffff" opacity=".34" />
            <path d="M20 22L32 20V34L16 42Z" fill="#8b7be8" opacity=".36" />
            <path d="M6 32L22 27L32 42H2Z" fill="#ffb7f2" opacity=".55" />
          </g>
          <path d={DIGITS[digit] ?? ""} fillRule="evenodd" fill="none" stroke="#ffffff" strokeOpacity=".85" strokeWidth=".9" strokeLinejoin="round" />
        </g>
      ))}
    </g>
  );
}
