/** Pipeline's teal wall: light falling across it and large pipes standing in its shade (Dec 2026). `mood` dims it on a loss. */
const LEFT_TOP = ["M-20 146H24Q57 146 57 179V1600", "M-20 208H92Q127 208 127 243V1600"];
const RIGHT_TOP = ["M410 120H372Q338 120 338 154V1600"];
/* Measured from the foot of the screen, up. */
const LEFT_FOOT = ["M53 -520V-104Q53 -67 16 -67H-20"];
const RIGHT_FOOT = ["M262 -520V-187Q262 -157 292 -157H410", "M333 -520V-133Q333 -97 369 -97H410"];

function Pipes({ paths, width, flanges }: { paths: readonly string[]; width: readonly number[]; flanges: readonly (readonly [number, number, number])[] }) {
  return (
    <>
      {paths.map((d, i) => (
        <g key={d} fill="none">
          <path d={d} stroke="#0f3f5f" strokeOpacity=".36" strokeWidth={width[i]! + 3} transform="translate(-5 6)" />
          <path d={d} stroke="#36708b" strokeWidth={width[i]} />
          <path d={d} stroke="#2c617d" strokeWidth={width[i]! * 0.36} transform={`translate(${width[i]! * -0.3} ${width[i]! * 0.3})`} />
          <path d={d} stroke="#6aa9bd" strokeOpacity=".24" strokeWidth={Math.max(2.5, width[i]! * 0.12)} transform={`translate(${width[i]! * 0.17} ${width[i]! * -0.17})`} />
        </g>
      ))}
      {flanges.map(([x, y, w]) => (
        <g key={`${x},${y}`}>
          <rect x={x - w / 2} y={y - 5} width={w} height="10" rx="3" fill="#346d88" stroke="#275e7a" strokeOpacity=".8" />
          <path d={`M${x - w / 2 + 3} ${y - 2.5}h${w - 6}`} stroke="#6aa6bb" strokeOpacity=".22" strokeWidth="1.5" />
        </g>
      ))}
    </>
  );
}

export function PipelineWall({ mood }: { mood?: "win" | "loss" | null }) {
  return (
    <div className="pl-wall" data-mood={mood ?? undefined}>
      <svg className="pl-wall-top" viewBox="0 0 390 520" preserveAspectRatio="xMinYMin meet">
        <Pipes paths={LEFT_TOP} width={[30, 25]} flanges={[[57, 194, 37]]} />
      </svg>
      <svg className="pl-wall-top" viewBox="0 0 390 520" preserveAspectRatio="xMaxYMin meet">
        <Pipes paths={RIGHT_TOP} width={[27]} flanges={[[334, 169, 28]]} />
      </svg>
      <svg className="pl-wall-foot" viewBox="0 -520 390 520" preserveAspectRatio="xMinYMax meet">
        <Pipes paths={LEFT_FOOT} width={[26]} flanges={[[53, -118, 28]]} />
      </svg>
      <svg className="pl-wall-foot" viewBox="0 -520 390 520" preserveAspectRatio="xMaxYMax meet">
        <Pipes paths={RIGHT_FOOT} width={[22, 34]} flanges={[[262, -206, 23]]} />
      </svg>
      <svg className="pl-wall-light" viewBox="0 0 390 844" preserveAspectRatio="none">
        <path d="M155 52h52L96 290H54zM222 52h70L104 422H48zM232 628h96L170 844h-72zM300 628h40L222 844h-38z" fill="#9adcec" fillOpacity=".05" />
      </svg>
      <span className="pl-wall-dusk" />
    </div>
  );
}
