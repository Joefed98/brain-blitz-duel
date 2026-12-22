import * as K from "./kit";
const q = new URLSearchParams(location.search);
const W = +q.get("w")!,
  H = +q.get("h")!,
  dpr = +(q.get("dpr") ?? 2),
  game = q.get("game")!,
  frame = q.get("frame")!;
const page = window as unknown as { __DUELZ_3D_FULL__?: boolean; __ctx?: K.Ctx };
page.__DUELZ_3D_FULL__ = true;
const st = document.getElementById("stage")!;
st.style.width = W + "px";
st.style.height = H + "px";
(async () => {
  try {
    await document.fonts.load("800 16px Archivo");
    const ctx = await K.open(
      document.getElementById("gl") as HTMLCanvasElement,
      W,
      H,
      dpr,
      document.getElementById("hud")!,
    );
    ctx.q = q;
    const m = await import(/* @vite-ignore */ `./${game}.ts`);
    await m.draw(ctx, frame);
    ctx.render();
    page.__ctx = ctx;
    document.title = "done";
  } catch (e) {
    console.error((e as Error)?.stack ?? e);
    document.title = "fail";
  }
})();
