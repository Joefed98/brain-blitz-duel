// title: Apex 3D — the three control schemes (mockup)
import { Q, chip } from "../kit.js";
import { apexPage } from "../apexPage.js";
const c = Q.get("c") || "joystick";
apexPage({ state: "controls", controls: c });
const text = {
  joystick: "<div class='t'>JOYSTICK · DEFAULT</div>Put a thumb down anywhere low: the ring appears under it. Left and right steer, up is throttle, pull back to brake.",
  tilt: "<div class='t'>TILT</div>Lean the phone to steer, like a wheel. Throttle is automatic; hold anywhere to brake. Calibrates to how you hold it at GO.",
  thumbs: "<div class='t'>TWO-THUMB HOLD ZONES</div>Hold the left half to steer left, the right half to steer right. Both together brake. Lifting both coasts.",
}[c];
const n = chip(text, "", "");
n.className = "note";
n.style.top = "52px";
