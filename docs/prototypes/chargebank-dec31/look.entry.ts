// The signed look's pieces, handed to the prototype page (see build-look.ts). Not part of the app.
// @ts-nocheck
import * as look from "../../../src/lib/arcade/chargebankLook2.renderer";
import * as art from "../../../src/lib/arcade/joulzArt.renderer";
import * as kept from "../../../src/lib/arcade/joulzKept.renderer";
globalThis.LOOK = { ...art, ...kept, ...look };
