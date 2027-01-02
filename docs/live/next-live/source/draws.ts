import { playCurlChamp } from "../../../../../scripts/live-curlchamp-bots";
import { curlChampLiveGame as g } from "../../../../../src/lib/live/games/curlchamp/game";
const n=[0,0]; const W={aim:110,weight:420,think:270};
for(let s=1;s<1500;s++){const m=playCurlChamp(s,[W,W],"normal",false);const t=m.state.play.table;if(t.extras)n[0]++;if(g.standing(m.state).winner===null){n[1]++;console.log("draw",s,t.points.join("-"),m.state.tick/60,"marks",t.sheet.live.join());if(n[1]>5)break;}}
console.log(n);
