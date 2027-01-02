import { CAPTAIN_POSES } from "../c3/captain3d.data";
const B:any=CAPTAIN_POSES as any; const base=B.ease;
const cape={pts:[[-0.25,0,1.02],[-0.29,0,0.42]],phase:0.4,twist:0.3};
const hipR={at:[0.16,-0.30,1.10],pole:[-0.35,-1,0.05],dir:[0.35,0.8,-0.45],up:[0.7,-0.5,0.5],shape:"fist"};
const hipL={at:[0.16,0.30,1.10],pole:[-0.35,1,0.05],dir:[0.35,-0.8,-0.45],up:[0.7,0.5,0.5],shape:"fist"};
const p=(o:any)=>({...base,cape,...o});
export const HOST:any={
 stand:base,
 welcome:p({chest:[0,-5,0],head:[0,-5,0],handL:{at:[0.30,0.70,1.36],pole:[-0.5,0.3,-1],dir:[0.45,0.8,0.3],up:[0.2,0.2,-1],shape:"open"},handR:{at:[0.30,-0.70,1.36],pole:[-0.5,-0.3,-1],dir:[0.45,-0.8,0.3],up:[0.2,-0.2,-1],shape:"open"}}),
 present:p({chest:[12,-3,-3],head:[26,-2,2],handL:{at:[0.22,0.80,1.50],pole:[-0.5,0.1,-1],dir:[0.25,1,0.14],up:[-0.9,0.2,0.5],shape:"open"},handR:hipR}),
 presentR:p({chest:[-12,-3,3],head:[-26,-2,-2],handR:{at:[0.22,-0.80,1.50],pole:[-0.5,-0.1,-1],dir:[0.25,-1,0.14],up:[-0.9,-0.2,0.5],shape:"open"},handL:hipL}),
 listen:p({chest:[6,6,-6],head:[14,6,-12],handR:{at:[0.10,-0.30,1.70],pole:[-0.2,-1,-0.3],dir:[-0.05,0.35,0.9],up:[0.2,-1,0.2],shape:"flat"},handL:hipL}),
 count:p({chest:[-4,-6,4],head:[0,-10,0],handR:{at:[0.10,-0.40,2.10],pole:[-0.2,-1,0.1],dir:[0.02,-0.06,1],up:[-1,0,0],shape:"fist"},handL:hipL}),
 doubt:p({chest:[0,3,0],head:[-10,8,14],handR:hipR,handL:hipL}),
 lean:p({pelvis:[[-0.10,0,0.95],[0,12,0]],chest:[0,30,0],head:[0,8,0],handL:{at:[0.32,0.32,0.72],pole:[-0.3,1,0.2],dir:[0.7,-0.2,-0.6],up:[0.6,0.3,0.7],shape:"rest"},handR:{at:[0.32,-0.32,0.72],pole:[-0.3,-1,0.2],dir:[0.7,0.2,-0.6],up:[0.6,-0.3,0.7],shape:"rest"},cape:{pts:[[-0.42,0,0.98],[-0.5,0,0.4]],phase:0.4,twist:0.3}}),
 applaud:p({chest:[4,-2,0],head:[8,2,-4],handL:{at:[0.40,0.09,1.42],pole:[-0.3,1,-0.6],dir:[0.5,-0.25,0.8],up:[0.1,1,0.1],shape:"flat"},handR:{at:[0.40,-0.07,1.42],pole:[-0.3,-1,-0.6],dir:[0.5,0.25,0.8],up:[0.1,-1,0.1],shape:"flat"}}),
 cheer:B.celebrate, back:base, run:B.run,
};
