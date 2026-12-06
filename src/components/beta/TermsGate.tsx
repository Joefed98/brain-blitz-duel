import { useState, type ReactNode } from "react";

import { Link } from "@tanstack/react-router";

import { agreeToTerms, termsAgreed } from "@/lib/beta/terms";

import { TermsScreen } from "./TermsScreen";

/**
 * Shows the beta terms at an entry point (a room link's join, the daily, a challenge) until this
 * device has agreed (once, lib/beta/terms.ts), then the screen itself. Never inside a room the device
 * is already in: the room route gates only its link join. The screens it wraps render on the phone
 * only (ssr: false), so the first render already knows: no flash of either.
 */
export function TermsGate({ children }: { children: ReactNode }) {
  const [agreed, setAgreed] = useState(() => termsAgreed());
  if (!agreed) return <TermsScreen onAgree={() => setAgreed(true)} />;
  return <>{children}</>;
}

/**
 * The challenge link's way in (stage 8 PR 8): no terms screen first, one line under Play instead, and the tap on Play
 * agrees (kept and recorded as I AGREE is, once). A device that has already agreed sees the same line.
 */
export function TermsLine() {
  return (
    <p data-terms-line className="jz-terms-line">
      No sign-up. By playing you agree to the{" "}
      <Link to="/terms" className="jz-terms-link">
        beta terms
      </Link>
      .
    </p>
  );
}

/** Playing from a challenge link agrees to the beta terms (once a device). */
export function agreeByPlaying(): void {
  if (!termsAgreed()) agreeToTerms();
}
