export const BEATS=[["01","waiting","Waiting"],["02","players","The players"],["03","title","Round title"],["04","live","The live round"],["05","moment","Somebody does something brilliant"],["06","last-ten","Last ten seconds"],["07","reveal","The reveal"],["08","replay","Best moment, replayed"],["09","standings","Standings"],["10","twist","The twist"],["11","final","The final, in the dark"],["12","winner","The winner"]];
export const BKEY=["lobby6","intro6","title5","live6","surge","last10","reveal6","best","stand6","twist","final","win6"];
export const DIRS={a:{n:"A. Match Night",i:"A live broadcast, with the room as the athletes.",w:"For competitive friends and sports fans, and best in a Classic room.",how:"The director cuts between full-height game pictures, a table and a race track along the bottom. The Captain commentates.",
 c:["The tunnel. The Captain has his back to you until everyone’s in.","The line-up under the floodlights, on the art from their own player cards.","The game fills the screen. Form and one to watch.","Three pictures, the round’s table, and everyone’s running total on one track.","A chart of running totals: the blue line crosses two others.","Cut to whoever is still playing, with the clock at full size.","Six bars fill, last place first.","Half speed, with the frame before and the frame after.","The table, the gaps, and the only race that matters.","The Captain reads it out. The player in last place chooses.","The pictures go off. Only who’s home.","One card in the light, two beside it."]},
b:{n:"B. Full Charge",i:"The set is the scoreboard: your column rises as you score.",w:"For everybody in the room, including whoever has never seen the game. My recommendation.",how:"Each player has one lit column on a stage. Its height is the running total, and the bright block on top is this round, not banked yet. The bolt in the wall lights up only while a round is live, and turns gold only for the winner.",
 c:["Your column lights when you’re ready. Jo’s is dark, so everyone looks at Jo.","The stage turns your colour and your column steps forward.","The Captain has the stage. The wall takes the category’s colour.","The bright blocks climb. One picture, of whoever’s leading the round.","The camera pushes in on the column that just passed two others.","The clock takes the side of the screen. Finished columns dim.","The blocks land and are banked. This is the loudest moment.","One picture, half speed, and the Captain applauds.","Columns slide into order. First place stands in gold light.","One column in a spotlight and three cards face down.","The stage goes dark. A tick when each player’s home.","The columns rise together and one keeps going. The wall turns gold."]},
c:{n:"C. Tonight’s Issue",i:"The evening draws itself as a comic, and you’re in it.",w:"For families and children, and for a TV with the sound off.",how:"Each beat is a page. Better players get bigger panels, the Captain talks in speech bubbles, and the finished issue goes to everyone’s phone.",
 c:["The cover. Players appear on it as they join.","Six panels in six colours.","A splash page for the game.","Six panels. The better the round’s going, the bigger the panel.","Kit bursts out of sixth place.","The panels narrow as the clock runs down.","The round’s winner takes most of the page.","Three panels: before, during, through.","Steps, with the Captain at the end of them.","Last place gets the big panel for once.","Dark panels until you’re home.","The back cover, and a copy for your phone."]}};
export const KEYS=[
["Pairing",[["pair","The TV shows a code. The host taps Connect TV and types it."],["paired","The set lights up the moment it’s paired."]]],
["The lobby, with the QR and the room code",[["lobby6","6 players"],["lobby2","2 players"],["lobby16","16 players: thinner columns, names on two lines"],["count","Everyone’s ready. The host starts it."]]],
["Player introductions",[["intro6","6 players: three seconds each"],["intro2","2 players: one shot, with the series between them"],["intro16","16 players: four at a time, eight seconds in all"]]],
["Round title",[["title1","A puzzle"],["title5","An arcade game"]]],
["The live round, a puzzle",[["livep6","6 players: progress and moments, never the letters"],["livep16","16 players"]]],
["The live round, an arcade game",[["live6","6 players"],["live2","2 players"],["live16","16 players"],["surge","A big climb"],["last10","The last ten seconds"]]],
["The live round, head to head on the live server",[["h2h2","2 players: one table, the whole stage"],["h2h6","6 players: three tables at once"],["h2h16","16 players: the closest table, and seven scores"]]],
["The reveal",[["reveal6","6 players"],["reveal16","16 players"],["best","The best moment"]]],
["Standings",[["stand6","6 players"],["stand2","2 players: only the gap matters"],["stand16","16 players"]]],
["The final and the winner",[["twist","Underdog’s pick"],["final","The final, dark"],["rise","The rise, last place first"],["win6","6 players"],["win2","2 players"],["win16","16 players"],["sign","The sign-off"]]],
["Party Night’s extra slots",[["vote","Choosing the next game"],["party","A party game on air: it gets 1920 × 944, the show keeps a strip"],["teams","Teams"]]],
["When something goes wrong",[["pause","A player’s phone drops"],["lost","The TV drops, so the phones take over"]]]];
export const HOSTOPT=[["h1","1. On stage all the time","He never leaves. It feels most like a show, but he takes a sixth of the stage from the columns and has to have something to do every second."],["h2","2. On stage between rounds, a lamp during play (recommended)","He owns the title, the reveal, the standings and the winner. While you play he’s a lit visor in the corner and a short line. The room looks at the players, then at him."],["h3","3. A voice with captions","Nobody on screen. Cheapest, and the captions do all the work with the sound off. It loses the face, which is the best thing we have."]];
export const POSES=["Stand","Welcome","Present, left","Present, right","Listen","Count in","Doubt","Lean in","Applaud","Cheer","Walk off","Run on"];
export const SCRIPT=[
["Title","The round’s title appears","Don’t look down.","Vertigo, Race the ball to the finish gate"],
["Count-in","Three seconds to go","(silence: he raises an arm)","3, 2, 1"],
["Live, 0:36","First player to pass 60","We have movement.","Ali’s block passes the rest"],
["Live, 0:27","A lead of the round changes hands","New name on top.","The picture cuts to that player"],
["Live, 0:19","The picture’s player is on a hard part","Ooh, that’s narrow.","Ali, 148"],
["Live, 0:14","Somebody climbs two places or more","Where did that come from?","Kit, 6th to 4th"],
["Live, 0:10","Ten seconds left, two or more still playing","(silence: the clock has it)","7"],
["Reveal","All results stored, blocks land","That, my friends, was a ball on a wall.","The round is Ali’s"],
["Replay","The round has a moment worth it","(silence, then he applauds)","0.2 seconds to spare"],
["Standings","Top two within 40, one round left","I’ve had closer shaves, but not many.","11 points in it"],
["Twist","Underdog’s pick opens","No pressure. Everyone’s watching.","Nkechi chooses the final"]];
export const FRESH=[
["Pools, not lines","14 triggers with 8 lines each is 112 lines. A six-round show uses about 25, so a night uses under a quarter of them."],
["The room remembers","A line isn’t used again in the same room until its pool is empty. Today’s rule only avoids the last line played."],
["Silence is a line","Two moments in a round stay quiet on purpose. Never more than five lines a round, never two within 20 seconds, as now."],
["He knows the history","From the third show he can say it: “We’ve been here before.” The names and numbers stay on screen: Priya leads 7 to 5."],
["Rare lines","One in 30 shows gets a line hardly anyone has heard. People will tell each other."],
["The set moves on","A new opening walk each month, and dressing for the season. The columns and the rules never change."]];
export const PHONES=[["p01_connect","Host: connect a TV"],["p02_host","Host: the controls stay here"],["p03_ready","Everyone: who you are up there"],["p04_call","Sends to the TV: Call it"],["p05_play","Playing: only the game"],["p06_cheer","Sends to the TV: Cheer"],["p07_round","After the reveal: your own numbers"],["p08_pick","Last place: Underdog’s pick"],["p09_home","The final: finished, and sworn to secrecy"],["p10_lost","No TV: the round title"],["p11_stand","No TV: standings"],["p12_win","No TV: the winner"]];
