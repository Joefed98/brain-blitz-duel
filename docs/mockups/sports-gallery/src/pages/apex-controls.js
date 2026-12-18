// title: Apex 3D — the three control schemes (mockup)
import { Q, chip } from "../kit.js";
import { apexPage } from "../apexPage.js";
const c = Q.get("c") || "joystick";
apexPage({ state: "controls", controls: c });
// a one-time hint at the first race with each scheme (never over the sky, gone after 4 s)
const text = {
  joystick: "Thumb down low · steer, up for throttle, back to brake",
  tilt: "Lean the phone to steer · hold anywhere to brake",
  thumbs: "Hold left or right to steer · both to brake",
}[c];
const n = chip(text, "", "left:50%;bottom:168px;transform:translateX(-50%);font-size:12px;white-space:normal;text-align:center;width:max-content;max-width:300px");
n.innerHTML = `<small>FIRST RACE</small>${text}`;
