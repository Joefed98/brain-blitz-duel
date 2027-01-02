export const COL={priya:"#D45389",ali:"#8A65F0",sam:"#00BF9F",kit:"#0087C7",jo:"#679700",nkechi:"#E3945F",bart:"#A7E9A4",freya:"#FF87FF",rowan:"#BF8FAF",hana:"#77C1DD",bilal:"#3F8787",oskar:"#BF6700",dev:"#8D97F4",tamsin:"#FF7F7F",lu:"#FFCFEF",marcus:"#8FA77F"};
export const NAME={priya:"Priya",ali:"Ali",sam:"Sam",kit:"Kit",jo:"Jo",nkechi:"Nkechi",bart:"Bartholomew_Smit",freya:"Freya",rowan:"Rowan",hana:"Hana",bilal:"Bilal",oskar:"Oskar",dev:"Dev",tamsin:"Tamsin",lu:"Lu",marcus:"Marcus"};
export const TIER={priya:"storm",ali:"volt",sam:"surge",kit:"charge",jo:"volt",nkechi:"surge",bart:"spark",freya:"charge",rowan:"spark",hana:"volt",bilal:"charge",oskar:"spark",dev:"charge",tamsin:"surge"};
export const TN={spark:1,charge:2,volt:3,surge:4,storm:5};
export const SIG={priya:"Crowns master",ali:"Hover master",sam:"Orbit adept",kit:"Forage adept",jo:"Pinball master",nkechi:"Apex adept"};
export const CORE6=["priya","sam","ali","kit","jo","nkechi"];
// the evening, round by round (R1 Forage, R2 Top Bins, R3 Puck Rush head to head, R4 Crowns, R5 Vertigo, R6 Downhill)
export const R={priya:[162,141,200,171,118,151],sam:[171,110,200,158,142,186],ali:[148,128,120,166,181,176],kit:[133,152,80,120,163,164],jo:[120,97,160,151,96,189],nkechi:[101,134,200,88,74,195]};
export const tot=(id,n)=>R[id].slice(0,n).reduce((a,b)=>a+b,0);
export const order=(n)=>[...CORE6].sort((a,b)=>tot(b,n)-tot(a,n));
export const T16=[["priya",792],["sam",781],["tamsin",760],["ali",743],["freya",731],["hana",705],["dev",690],["kit",648],["jo",624],["bilal",611],["nkechi",597],["bart",580],["rowan",561],["lu",540],["oskar",522],["marcus",498]];
