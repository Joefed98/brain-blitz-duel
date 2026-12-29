import { KitArt } from "@/components/shop/KitArt";
/** The Joules bolt mark (electric lime, `--jz-joules`): decorative, the figure beside it says the number. */
export function JoulesBolt({ size = 16 }: { size?: number }) {
  return <KitArt name="joules" size={size} className="joules-bolt" />;
}
