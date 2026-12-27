import { Link } from "@tanstack/react-router";

import { ageRefused, agreeToTerms, termsAgreed } from "@/lib/beta/terms";

/**
 * The challenge link's way in (stage 8 PR 8) and the first-time welcome's (27 Dec 2026): no terms screen first, one line
 * beside the button that plays instead, and the tap on it agrees (kept and recorded as I AGREE is, once). A device that has
 * already agreed sees the same line.
 */
export function TermsLine() {
  return (
    <p data-terms-line className="jz-terms-line">
      No sign-up. By playing you say you’re 18 or over and agree to the{" "}
      <Link to="/terms" className="jz-terms-link">
        beta terms
      </Link>
      .
    </p>
  );
}

/** Playing past the line agrees to the beta terms (once a device). False on a phone refused as under 18: nothing starts. */
export function agreeByPlaying(): boolean {
  if (ageRefused()) return false;
  if (!termsAgreed()) agreeToTerms();
  return true;
}
