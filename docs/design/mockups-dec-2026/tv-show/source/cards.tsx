import { createRoot } from "react-dom/client";
import { FullCard, MiniPlayerCard, PlayerBand, PlayerDisc } from "@/design/identity/card/PlayerCards";
import { PLAYERS } from "./players.mjs";
import "@/design/tokens.css"; import "@/design/identity/card/card.css";
const P = (p:any)=> p.guest ? {kind:"guest",name:p.name,guestColour:p.c} : {kind:"card",name:p.name,look:{cardArt:"card-art."+p.art,frame:"frame."+p.frame,nameColour:null,avatar:{id:p.av,colour:p.avc??p.c,gem:p.gem??null}},playerNumber:p.no,title:p.title??"Rookie",signature:p.sig??null,rank:p.tier?{tier:p.tier}:null,pins:p.pins??[]} as any;
createRoot(document.getElementById("r")!).render(<div>
 {PLAYERS.map((p:any)=><div key={p.id} style={{display:"flex",gap:20,padding:10,alignItems:"flex-start"}}>
  <div id={"full-"+p.id} style={{display:"inline-block"}}><FullCard player={P(p)} width={320}/></div>
  <div id={"mini-"+p.id} style={{display:"inline-block"}}><MiniPlayerCard player={P(p)} height={112}/></div>
  <div id={"band-"+p.id} style={{display:"block",width:300}}><PlayerBand player={P(p)}/></div>
  <div id={"disc-"+p.id} style={{display:"inline-block"}}><PlayerDisc player={P(p)} size={96}/></div>
 </div>)}</div>);
