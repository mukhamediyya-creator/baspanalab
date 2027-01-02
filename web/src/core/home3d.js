// 3D view of "how big is N square metres": a flat drawn to scale, with more rooms and furniture as it grows.
// Plain canvas with a small perspective projection, so no 3D library has to be downloaded.
// Units are metres: x along the long side, y along the short side, z up.
// The living room is a Kazakh zal: a patterned carpet, a low round table with korpe (quilted mats) around it,
// a chest with a stack of folded korpe, and a carpet on the wall.
const RATIO=1.35,WALL=2.7,THICK=.2,INNER=.1,LOW=1.1,GAP=.06;
export function homeSize(area){const a=Math.max(4,area),w=Math.sqrt(a*RATIO);return {w,d:a/w}}

// One layout per flat size. A row is [share of the depth, [[room, share of the width], ...]].
// `rooms` counts living rooms and bedrooms, the way flats are advertised.
const LAYOUTS=[
  {from:0,rooms:1,rows:[[1,[['studio',1]]]]},
  {from:18,rooms:1,rows:[[1,[['studio',3],['bath',1.1]]]]},
  {from:30,rooms:1,rows:[[.6,[['main',1.35],['kitchen',1]]],[.4,[['bath',1],['hall',2]]]]},
  {from:45,rooms:2,rows:[[.56,[['living',1.5],['bedroom',1]]],[.44,[['kitchen',1.35],['bath',.75],['hall',.8]]]]},
  {from:65,rooms:3,rows:[[.56,[['living',1.7],['bedroom',1],['kids',1]]],[.44,[['kitchen',1.35],['bath',.7],['hall',.9]]]]},
  {from:95,rooms:4,rows:[[.55,[['living',1.7],['bedroom',1.1],['kids',1]]],[.45,[['kitchen',1.3],['bath',.65],['hall',.65],['study',1]]]]},
  {from:135,rooms:5,rows:[[.53,[['living',1.8],['bedroom',1.2],['kids',1],['study',1]]],[.47,[['kitchen',1.2],['dining',1.1],['bath',.65],['hall',.7],['guest',1]]]]},
  {from:185,rooms:6,rows:[[.36,[['living',1.9],['bedroom',1.1],['bath',.65]]],[.3,[['kitchen',1.3],['dining',1.2],['hall',.9],['bath',.6]]],[.34,[['kids',1],['study',1],['guest',1],['kids2',1]]]]},
  {from:250,rooms:7,rows:[[.36,[['living',1.9],['bedroom',1.1],['bath',.65]]],[.3,[['kitchen',1.3],['dining',1.2],['hall',.7],['bath',.6],['gym',1.1]]],[.34,[['kids',1],['study',1],['guest',1],['kids2',1]]]]},
  {from:330,rooms:8,rows:[[.36,[['living',1.9],['bedroom',1.2],['bath',.7],['play',1]]],[.3,[['kitchen',1.3],['dining',1.2],['hall',.7],['bath',.6],['gym',1.1]]],[.34,[['kids',1],['study',1],['guest',1],['kids2',1]]]]}
];
/** The layout for an area, or for a real flat whose number of rooms is known: then the rooms decide and the area only scales them. */
const layoutFor=(area,rooms)=>{
  if(!rooms||(rooms===1&&area<30))return LAYOUTS.filter(l=>area>=l.from).pop();
  const same=LAYOUTS.filter(l=>l.rooms===Math.min(rooms,8)&&l.rows.length>1);
  return same.filter(l=>area>=l.from).pop()??same[0];
};
export const roomCount=area=>layoutFor(area).rooms;

/** Rooms (their clear floor) and the low partition walls between them, with door gaps. */
export function floorPlan(area,count){
  const {w:W,d:D}=homeSize(area),{rows,from}=layoutFor(area,count),rooms=[],walls=[],doors=[],half=INNER/2;
  const total=rows.reduce((n,r)=>n+r[0],0);
  let y=0;
  const edges=rows.map(([share])=>{const y0=y;y+=D*share/total;return [y0,y]});
  rows.forEach(([,cells],r)=>{
    const [y0,y1]=edges[r],sum=cells.reduce((n,c)=>n+c[1],0),top=r?y0+half:0,bottom=r<rows.length-1?y1-half:D;
    let x=0;
    cells.forEach(([type,share],i)=>{
      const x0=x;x+=W*share/sum;
      const left=i?x0+half:0,right=i<cells.length-1?x-half:W;
      rooms.push({type,x:left,y:top,w:right-left,d:bottom-top,x0,x1:x,row:r});
      if(!i)return;
      // Partition between two neighbours, with a doorway in the middle.
      const gap=Math.min(.9,(bottom-top)*.4),mid=(top+bottom)/2;
      walls.push({x:x0-half,y:top,w:INNER,d:mid-gap/2-top},{x:x0-half,y:mid+gap/2,w:INNER,d:bottom-mid-gap/2});
      doors.push({x:x0-half-.6,y:mid-gap/2,w:1.2+INNER,d:gap});
    });
  });
  // Walls between rows. The doorways belong to the rooms of the outer rows.
  for(let r=1;r<rows.length;r++){
    const line=edges[r][0],side=rooms.filter(room=>room.row===(r===1?0:r));
    let x=0;
    for(const room of side){
      const gap=Math.min(.9,room.w*.45),at=room.x+(room.w-gap)/2;
      walls.push({x,y:line-half,w:at-x,d:INNER});
      doors.push({x:at,y:line-half-.6,w:gap,d:1.2+INNER});
      x=at+gap;
    }
    walls.push({x,y:line-half,w:W-x,d:INNER});
  }
  return {from,rooms,walls:walls.filter(w=>w.w>.01&&w.d>.01),doors};
}

// Furniture pieces at real sizes. Each is drawn with its back to the wall at y=0.
const b=(x,y,w,d,h,color,z=0)=>({x,y,z,w,d,h,color});
const piece=(w,d,...boxes)=>({w,d,boxes});
const WOOD='#c08a52',DARK='#8a5430',RED='#a8321f',TEAL='#2f7f83',GOLD='#dba136',BLUE='#3d6a9e',WINE='#8a2c3e',OLIVE='#7c8f3f',ROSE='#d58a7c',CREAM='#fbf1dc';
/** Top of a carpet: `rug` is [field, border, motif]. A quilted mat has one `panel` colour inside its edge. */
const rug=(x,y,w,d,colors=[RED,'#22304f',GOLD])=>({...b(x,y,w,d,.02,colors[0]),rug:colors});
const korpe=(x,y,w,d,color,panel,z=.02)=>({...b(x,y,w,d,.1,color,z),panel});
const disc=(x,y,size,h,color,z=0)=>({...b(x,y,size,size,h,color,z),round:true});
const bed=(w,cover,panel=CREAM)=>piece(w,2.1,b(0,0,w,.1,1,DARK),b(0,.1,w,2,.3,WOOD),b(.03,.13,w-.06,1.94,.2,'#ffffff',.3),{...b(.03,.75,w-.06,1.32,.05,cover,.5),panel},
  ...(w>1.2?[b(.15,.2,w/2-.25,.38,.1,CREAM,.5),b(w/2+.1,.2,w/2-.25,.38,.1,CREAM,.5)]:[b(.15,.2,w-.3,.38,.1,CREAM,.5)]));
const sofa=(w,color=TEAL,seat='#4a9a9c',cushions=[GOLD,RED])=>piece(w,.9,b(0,0,w,.25,.8,color),b(0,.25,w,.65,.42,seat),b(.12,.27,.4,.16,.32,cushions[0],.42),b(w-.52,.27,.4,.16,.32,cushions[1],.42));
const wardrobe=(w,color='#d9c3a0')=>piece(w,.6,b(0,0,w,.6,2,color),b(w/2-.02,.6,.04,.02,1.7,DARK,.15));
const night=piece(.45,.45,b(0,0,.45,.45,.5,WOOD),b(.14,.12,.17,.17,.3,'#f4dfa0',.5));
const dresser=(color=WOOD)=>piece(1.1,.45,b(0,0,1.1,.45,.85,color),b(.08,.45,.94,.02,.03,CREAM,.42));
const tv=piece(1.6,.4,b(0,0,1.6,.4,.5,DARK),b(.3,.08,1,.06,.6,'#2b2320',.5));
const coffee=piece(1,.6,b(0,0,1,.6,.38,WOOD));
const armchair=(color=GOLD,seat='#e9bd62')=>piece(.85,.85,b(0,0,.85,.22,.8,color),b(0,.22,.85,.63,.42,seat));
const plant=piece(.48,.48,b(.08,.08,.32,.32,.35,'#b5673f'),b(0,0,.48,.48,.75,'#4f9a63',.35));
const shelf=w=>piece(w,.35,b(0,0,w,.35,1.8,DARK),b(.08,.35,w*.35,.02,.3,RED,1.1),b(w*.5,.35,w*.18,.02,.3,TEAL,1.1),b(w*.55,.35,w*.3,.02,.3,GOLD,.6),b(.08,.35,w*.25,.02,.3,BLUE,.6));
const desk=(seat=RED)=>piece(1.3,1.25,b(0,0,1.3,.65,.74,WOOD),b(.35,.1,.6,.06,.4,'#2b2320',.74),b(.43,.75,.45,.45,.45,seat),b(.43,1.15,.45,.1,.45,seat,.45));
const fridge=piece(.65,.65,b(0,0,.65,.65,1.9,'#efe6d6'));
const counter=w=>piece(w,.64,b(0,0,w,.62,.86,TEAL),b(0,0,w,.64,.05,'#ead9b8',.86),b(w*.6,.12,Math.min(.55,w*.35),.4,.02,'#2b1f17',.91),b(w*.14,.12,Math.min(.5,w*.25),.4,.02,'#c9d6d4',.91));
const SEATS=[RED,GOLD,TEAL,WINE,OLIVE,BLUE];
const table=seats=>{const n=seats/2,w=n*.75,boxes=[b(0,.5,w,.9,.74,WOOD),b(.1,.75,w-.2,.4,.01,CREAM,.74)];
  for(let i=0;i<n;i++)for(const y of [0,1.5])boxes.push(b(i*.75+.17,y,.4,.4,.45,SEATS[(i*2+(y?1:0))%6]));return piece(w,1.9,...boxes)};
const tub=piece(1.7,.75,b(0,0,1.7,.75,.55,'#ffffff'),b(.1,.1,1.5,.55,.02,'#bfe3ee',.55));
const shower=piece(.9,.9,b(0,0,.9,.9,.1,'#ffffff'),b(.4,.4,.1,.1,.02,'#cdb389',.1),b(0,0,.9,.04,1.9,'#bfe3ee'));
const toilet=piece(.45,.7,b(0,0,.45,.2,.75,'#ffffff'),b(.04,.2,.37,.5,.4,'#f2f5f4'));
const sink=piece(.6,.45,b(0,0,.6,.45,.8,'#7fa9a8'),b(.08,.07,.44,.32,.1,'#ffffff',.8));
const washer=piece(.6,.6,b(0,0,.6,.6,.85,'#efe6d6'),b(.14,.6,.32,.02,.32,'#8d9aa0',.28));
const bench=piece(1,.4,b(0,0,1,.4,.4,WOOD),b(.03,.03,.94,.34,.07,WINE,.4));
const coats=piece(.9,.35,b(0,0,.9,.35,.1,DARK),b(.05,.1,.08,.15,1.6,DARK,.1),b(.77,.1,.08,.15,1.6,DARK,.1),b(.2,.08,.22,.2,.8,BLUE,.8),b(.5,.08,.22,.2,.7,GOLD,.9));
const treadmill=piece(.85,1.8,b(0,0,.85,1.8,.2,'#33241a'),b(.1,.05,.08,.1,1.1,'#cdb389',.2),b(.67,.05,.08,.1,1.1,'#cdb389',.2),b(.1,.05,.65,.12,.2,'#5a3320',1.2));
const weights=piece(1.2,.45,b(0,0,1.2,.45,.5,'#5a4636'),b(.1,.1,.25,.25,.22,BLUE,.5),b(.48,.1,.25,.25,.22,RED,.5),b(.86,.1,.25,.25,.22,OLIVE,.5));
const mat=(color=TEAL)=>piece(.7,1.8,b(0,0,.7,1.8,.04,color));
const toys=piece(.9,.5,b(0,0,.9,.5,.45,'#e9bd62'),b(.1,.1,.25,.25,.2,'#4f93c4',.45),b(.55,.15,.22,.22,.18,'#d9605a',.45));
const tent=piece(1.2,1.2,b(0,0,1.2,1.2,.5,'#e8cf8a'),b(.2,.2,.8,.8,.4,'#4a9a9c',.5),b(.4,.4,.4,.4,.35,'#d9605a',.9));
const kidTable=piece(1.3,.7,b(.35,.05,.6,.6,.5,'#f4dfa0'),b(0,.2,.3,.3,.3,'#4f93c4'),b(1,.2,.3,.3,.3,'#d9605a'));
/** The heart of the zal: a low round table with tea, korpe on its four sides, all on one carpet. */
const dastarkhan=size=>{
  const t=size*.42,m=(size-t)/2,k=size*.17,e=size*.07,l=size*.46,o=(size-l)/2,c=size/2;
  return {...piece(size,size,rug(0,0,size,size),
    korpe(o,e,l,k,GOLD,WINE),korpe(o,size-e-k,l,k,TEAL,CREAM),korpe(e,o,k,l,BLUE,GOLD),korpe(size-e-k,o,k,l,OLIVE,ROSE),
    disc(m,m,t,.06,CREAM,.3),disc(m+t*.3,m+t*.3,t*.4,.28,DARK,.02),
    disc(c-.11,c-.11,.22,.2,GOLD,.36),disc(c-.06,c-.06,.12,.08,'#b87a1e',.56),
    ...[[-1,0],[1,0],[0,-1],[0,1]].map(([x,y])=>disc(c+x*t*.33-.06,c+y*t*.33-.06,.12,.05,'#ffffff',.36))),one:'dastarkhan'};
};
/** For a large zal: a long low table for guests, korpe all around it. */
const feast=(w,d)=>{
  const e=d*.07,k=d*.17,tw=w-2*(e+k)-.5,td=d*.34,x=(w-tw)/2,y=(d-td)/2,n=Math.max(2,Math.round(tw/1.5)),l=tw/n,cloths=[[GOLD,WINE],[TEAL,CREAM],[ROSE,RED],[BLUE,GOLD],[OLIVE,CREAM],[WINE,GOLD]],cups=Math.round(tw/.6);
  return {...piece(w,d,rug(0,0,w,d),
    ...Array.from({length:n*2},(_,i)=>korpe(x+(i>>1)*l+.04,i%2?d-e-k:e,l-.08,k,...cloths[i%6])),
    korpe(e,y,k,td,...cloths[4]),korpe(w-e-k,y,k,td,...cloths[5]),
    b(x+.25,y+td*.3,tw-.5,td*.4,.28,DARK,.02),b(x,y,tw,td,.06,WOOD,.3),b(x+.1,y+td*.16,tw-.2,td*.68,.01,CREAM,.36),
    disc(w/2-.13,d/2-.13,.26,.24,GOLD,.37),disc(w/2-.07,d/2-.07,.14,.09,'#b87a1e',.61),
    ...Array.from({length:cups*2},(_,i)=>disc(x+tw*((i>>1)+.5)/cups-.06,i%2?y+td*.72-.06:y+td*.28-.06,.12,.05,'#ffffff',.37))),one:'dastarkhan'};
};
/** Zhuk: a painted chest with folded korpe piled on it, one colour over another. */
const zhuk=(w=1.3)=>piece(w,.55,b(0,0,w,.55,.5,WINE),...[.12,.5,.88].map(u=>b(w*u-.05,.55,.1,.015,.4,GOLD,.05)),
  ...[BLUE,GOLD,RED,TEAL,ROSE,OLIVE].map((color,i)=>b(.06+i*.015,.05,w-.12-i*.03,.46,.11,color,.5+i*.115)));

// What each room holds, in order of importance, with the walls to try ('c' is the middle).
// A piece that does not fit is left out, so small rooms stay usable.
// Pieces that share a `one` are versions of the same thing: only the first that fits is placed.
const FURNISH={
  studio:[[counter(1.6),'tl'],[fridge,'tl'],[bed(1.4,BLUE),'rbt'],[dastarkhan(1.7),'c'],[dastarkhan(1.35),'c'],[sofa(1.7),'lbt'],[wardrobe(1.1),'btr'],[plant,'blr']],
  // A one-room flat: the zal is the bedroom too, so the sofa folds out and a bed comes as soon as it fits.
  main:[[dastarkhan(2),'c'],[dastarkhan(1.7),'c'],[dastarkhan(1.35),'c'],[sofa(2),'ltrb'],[zhuk(1),'trlb'],[bed(1.4,BLUE),'rlt'],[tv,'blrt'],[wardrobe(1.2),'rt'],[night,'tb'],[plant,'rtbl']],
  // Tall pieces go to the far walls only, so nothing hides the table from the side the flat is first seen from.
  living:[[feast(5.2,3),'c'],[feast(4.2,2.7),'c'],[dastarkhan(3),'c'],[dastarkhan(2.5),'c'],[dastarkhan(2.1),'c'],[dastarkhan(1.8),'c'],[sofa(2.6),'tlr'],[sofa(2),'tlrb'],[zhuk(),'rtl'],[tv,'blr'],[shelf(1.4),'rt'],[armchair(WINE,'#b0485a'),'tlrb'],[plant,'trbl'],[dresser(),'blr'],[plant,'blr'],[sofa(2,WINE,'#b0485a',[CREAM,GOLD]),'rlb'],[armchair(),'rlb']],
  bedroom:[[bed(1.8,BLUE),'tlr'],[night,'t'],[night,'t'],[wardrobe(1.9),'lrb'],[dresser(),'brl'],[armchair(ROSE,'#e6ab9f'),'brl'],[plant,'btr'],[desk(TEAL),'rbl']],
  kids:[[bed(.95,GOLD,'#f6dd9c'),'ltr'],[desk(BLUE),'trb'],[wardrobe(1.2,'#a9c6c4'),'blr'],[toys,'rbl'],[shelf(.9),'rtb'],[plant,'br'],[bed(.95,TEAL),'rbt'],[kidTable,'c']],
  kids2:[[bed(.95,OLIVE,'#dfe6b4'),'rtl'],[desk(),'tlb'],[wardrobe(1.2,'#e3b7a8'),'brl'],[toys,'lbr'],[shelf(.9),'ltb'],[plant,'bl'],[armchair(),'br'],[kidTable,'c']],
  guest:[[bed(1.5,WINE),'trl'],[wardrobe(1.3),'lbr'],[night,'t'],[armchair(TEAL,'#4a9a9c'),'brl'],[dresser(),'rbl'],[plant,'blr'],[tv,'blr']],
  study:[[desk(),'tlr'],[shelf(1.4),'lrt'],[shelf(1.4),'rlb'],[armchair(OLIVE,'#a3b366'),'brl'],[plant,'trb'],[sofa(1.7,BLUE,'#6a93c0',[GOLD,CREAM]),'blr'],[coffee,'c']],
  kitchen:[[counter(2.4),'tlrb'],[fridge,'tlrb'],[counter(1.4),'lr'],[table(4),'c'],[table(2),'c'],[plant,'brl'],[dresser(),'br'],[washer,'br']],
  dining:[[table(6),'c'],[table(4),'c'],[dresser(OLIVE),'tlr'],[plant,'trbl'],[shelf(1.2),'lrb'],[plant,'blr']],
  bath:[[tub,'tlr'],[shower,'tlr'],[toilet,'lrb'],[sink,'rlb'],[washer,'brl'],[shower,'brl'],[sink,'lrb']],
  hall:[[coats,'blr'],[wardrobe(1.2),'lrt'],[bench,'rbl'],[plant,'brt'],[dresser(),'lrt'],[armchair(),'rlb']],
  gym:[[treadmill,'tlr'],[weights,'blr'],[mat(),'lr'],[treadmill,'tr'],[mat(ROSE),'c'],[shelf(.9),'lrb'],[plant,'br']],
  play:[[tent,'tlr'],[kidTable,'c'],[toys,'blr'],[toys,'rlt'],[shelf(1.2),'ltb'],[sofa(1.7,GOLD,'#e9bd62',[TEAL,RED]),'brl'],[plant,'tr']]
};

// Turns a piece so its back faces the wall on side t, b, l or r.
function turned(p,side){
  const flip=side==='l'||side==='r';
  const w=flip?p.d:p.w,d=flip?p.w:p.d;
  const boxes=p.boxes.map(q=>{const r=flip?{...q,x:q.y,y:q.x,w:q.d,d:q.w}:{...q};if(side==='b')r.y=d-r.y-r.d;if(side==='r')r.x=w-r.x-r.w;return r});
  return {w,d,boxes};
}
const overlaps=(p,q)=>p.x<q.x+q.w-1e-9&&q.x<p.x+p.w-1e-9&&p.y<q.y+q.d-1e-9&&q.y<p.y+p.d-1e-9;

/** Furnishes every room of the plan; items never overlap each other, the walls or the doorways. */
export function furniture(area,count){
  const plan=floorPlan(area,count),items=[],grow=count?1:Math.min(1,(area-plan.from)/2+.6);
  for(const room of plan.rooms){
    const taken=[...plan.doors],done=new Set();
    for(const [p,sides] of FURNISH[room.type]){
      if(p.one&&done.has(p.one))continue;
      const places=[];
      for(const side of sides){
        const t=turned(p,side==='c'?'t':side),sx=room.w-t.w-2*GAP,sy=room.d-t.d-2*GAP;
        if(sx<0||sy<0)continue;
        if(side==='c')for(const [u,v] of [[.5,.5],[.5,.7],[.5,.3],[.3,.5],[.7,.5],[.2,.2],[.8,.2],[.2,.8],[.8,.8]])places.push({t,x:sx*u,y:sy*v});
        else for(const u of [0,.5,1,.25,.75])places.push(side==='t'?{t,x:sx*u,y:0}:side==='b'?{t,x:sx*u,y:sy}:side==='l'?{t,x:0,y:sy*u}:{t,x:sx,y:sy*u});
      }
      for(const {t,x,y} of places){
        const spot={x:room.x+GAP+x,y:room.y+GAP+y,w:t.w,d:t.d};
        // A small margin keeps a passage between pieces.
        const wide={x:spot.x-.12,y:spot.y-.12,w:spot.w+.24,d:spot.d+.24};
        if(taken.some(other=>overlaps(wide,other)))continue;
        taken.push(spot);if(p.one)done.add(p.one);
        items.push({room:room.type,grow,boxes:t.boxes.map(q=>({...q,x:q.x+spot.x,y:q.y+spot.y}))});
        break;
      }
    }
  }
  return items;
}

/** The floor a piece takes, whatever boxes it is made of. */
export function footprint({boxes}){
  const x=Math.min(...boxes.map(q=>q.x)),y=Math.min(...boxes.map(q=>q.y));
  return {x,y,w:Math.max(...boxes.map(q=>q.x+q.w))-x,d:Math.max(...boxes.map(q=>q.y+q.d))-y};
}
/** The same piece with its corner at x, y, kept inside the flat. */
export function movedTo(item,x,y,area){
  const {w:W,d:D}=homeSize(area),at=footprint(item);
  const dx=Math.max(0,Math.min(W-at.w,x))-at.x,dy=Math.max(0,Math.min(D-at.d,y))-at.y;
  return {...item,boxes:item.boxes.map(q=>({...q,x:q.x+dx,y:q.y+dy}))};
}
/** Whether a piece can stand where it is: not in a wall, not before a door, not on another piece. */
export function canStand(item,others,area,count){
  const at=footprint(item),{w:W,d:D}=homeSize(area),{walls,doors}=floorPlan(area,count);
  return at.x>=-1e-6&&at.y>=-1e-6&&at.x+at.w<=W+1e-6&&at.y+at.d<=D+1e-6&&![...walls,...doors,...others.map(footprint)].some(q=>overlaps(at,q));
}
const STEPS=[];
for(let i=-15;i<=15;i++)for(let j=-15;j<=15;j++)STEPS.push([i/10,j/10]);
STEPS.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
/** The piece where it is, or in the nearest free place within a metre and a half; null when there is none. */
export function settle(item,others,area,count){
  const at=footprint(item);
  for(const [dx,dy] of STEPS){const next=movedTo(item,at.x+dx,at.y+dy,area);if(canStand(next,others,area,count))return next}
  return null;
}
/** A quarter turn on the spot, or next to it where there is no room. */
export function quarterTurn(item,others,area,count){
  const at=footprint(item);
  const turn={...item,boxes:item.boxes.map(q=>({...q,x:at.d-(q.y-at.y)-q.d,y:q.x-at.x,w:q.d,d:q.w}))};
  return settle(movedTo(turn,at.x+(at.w-at.d)/2,at.y+(at.d-at.w)/2,area),others,area,count);
}

const FLOORS={living:'#e5cda3',main:'#e5cda3',bath:'#eadfc8',kitchen:'#e4e3d2',dining:'#e9e0c9',hall:'#e2d6bd',gym:'#e8dcc4',kids:'#efe0c4',kids2:'#eae0d6',play:'#efe6c2',bedroom:'#e9d9bd'};

/** Far-to-near order for boxes on a floor. Ones that sit on each other go bottom up. */
function paintOrder(list,sin,cos,depthOf){
  const behind=(p,q)=>{
    let vote=0;
    if(p.x+p.w<=q.x+1e-6)vote+=sin<0?1:-1;else if(q.x+q.w<=p.x+1e-6)vote+=sin<0?-1:1;
    if(p.y+p.d<=q.y+1e-6)vote+=cos<0?1:-1;else if(q.y+q.d<=p.y+1e-6)vote+=cos<0?-1:1;
    if(!vote&&overlaps(p,q))vote=(p.z||0)<(q.z||0)?1:(p.z||0)>(q.z||0)?-1:0;
    return vote>0;
  };
  const next=list.map(()=>[]),waits=list.map(()=>0),depth=list.map(p=>depthOf(p.x+p.w/2,p.y+p.d/2));
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    if(behind(list[i],list[j])){next[i].push(j);waits[j]++}else if(behind(list[j],list[i])){next[j].push(i);waits[i]++}
  }
  const left=new Set(list.keys()),out=[];
  while(left.size){
    let pick=-1,ready=false;
    for(const i of left){const free=waits[i]<=0;if(pick<0||(free&&!ready)||(free===ready&&depth[i]>depth[pick])){pick=i;ready=free}}
    left.delete(pick);out.push(list[pick]);
    for(const j of next[pick])waits[j]--;
  }
  return out;
}

const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(v*k)));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
export const HOME_YAW=2.48;

/** Where a point of the flat is on the picture (P), and which point of the floor is under a point of the picture (floor). */
export function homeView(width,height,{area,fit,yaw,pitch=.66}){
  const {w:W,d:D}=homeSize(area),big=homeSize(fit),radius=Math.hypot(big.w,big.d)/2+.6;
  const cos=Math.cos(yaw),sin=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),dist=radius*5;
  const scale=Math.min(width/(radius*2.3),height/(radius*2*sp+WALL*1.75));
  const cy=height*.55+WALL*cp*scale*.42;
  const depthOf=(x,y)=>(x-W/2)*sin+(y-D/2)*cos;
  const P=(x,y,z)=>{const px=(x-W/2)*cos-(y-D/2)*sin,py=depthOf(x,y),k=scale*dist/(dist+py*cp-z*sp);return [width/2+px*k,cy-(z*cp+py*sp)*k,k]};
  const floor=(sx,sy)=>{const v=sy-cy,py=-v*dist/(sp*scale*dist+v*cp),px=(sx-width/2)*(dist+py*cp)/(scale*dist);return [W/2+px*cos+py*sin,D/2-px*sin+py*cos]};
  return {W,D,cos,sin,cp,scale,depthOf,P,floor};
}
/** The piece under a point of the picture, the nearest one if several are in line; -1 when there is none. */
export function pieceAt(view,items,sx,sy){
  let found=-1,nearest=Infinity;
  items.forEach((item,index)=>{
    for(const q of item.boxes){
      const z=q.z*item.grow,h=q.h*item.grow,corners=[0,1].flatMap(t=>[[q.x,q.y],[q.x+q.w,q.y],[q.x+q.w,q.y+q.d],[q.x,q.y+q.d]].map(([x,y])=>view.P(x,y,z+h*t)));
      // Inside the outline of the box: no side of its convex hull has the point on the outer side.
      const inside=corners.some((a,i)=>corners.some((c,j)=>j>i&&corners.some((e,k)=>k>j&&within([sx,sy],a,c,e))));
      const away=view.depthOf(q.x+q.w/2,q.y+q.d/2)-z*.5;
      if(inside&&away<nearest){nearest=away;found=index}
    }
  });
  return found;
}
const within=(p,a,b,c)=>{const side=(u,v)=>(v[0]-u[0])*(p[1]-u[1])-(v[1]-u[1])*(p[0]-u[0]),x=side(a,b),y=side(b,c),z=side(c,a);return (x>=0&&y>=0&&z>=0)||(x<=0&&y<=0&&z<=0)};

/** `rooms` fixes the number of rooms; `items` are pieces already moved by hand; `held` is the piece in hand, {index, lifted, free}. */
export function drawHome(ctx,width,height,{area,fit,yaw,pitch=.66,meter=v=>v.toFixed(1)+' m',zalName='',rooms=0,items:own,held}){
  const {W,D,cos,sin,cp,scale,depthOf,P}=homeView(width,height,{area,fit,yaw,pitch});
  const poly=(pts,fill,stroke)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}};
  const facing=q=>{let s=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];s+=a[0]*b[1]-b[0]*a[1]}return s<0};
  const box=({x,y,z=0,w,d,h,color,round,panel,rug},top,light=[.84,.74,.8,.9])=>{
    const c=round?Array.from({length:20},(_,i)=>{const a=i*Math.PI/10;return [x+w/2*(1+Math.cos(a)),y+d/2*(1+Math.sin(a))]}):[[x,y],[x+w,y],[x+w,y+d],[x,y+d]];
    const lo=c.map(p=>P(p[0],p[1],z)),hi=c.map(p=>P(p[0],p[1],z+h)),n=c.length;
    for(let i=0;i<n;i++){const j=(i+1)%n,q=[lo[i],lo[j],hi[j],hi[i]];if(!facing(q))continue;
      // A round piece takes its light from the same four sides, blended by the direction it faces.
      const a=(i+.5)*Math.PI/10,cx=Math.cos(a),cy=Math.sin(a),f=shade(color,round?cx*cx*light[cx>0?1:3]+cy*cy*light[cy>0?2:0]:light[i]);poly(q,f,f)}
    const t=top||color;poly(hi,t,shade(t,.94));
    const at=(u,v)=>P(x+u,y+v,z+h);
    if(rug)carpet(at,w,d,rug);
    if(panel){const i=Math.min(w,d)*.2;poly([at(i,i),at(w-i,i),at(w-i,d-i),at(i,d-i)],panel)}
  };
  /** A Kazakh carpet on any flat surface: a border of small diamonds, a field with stepped ones. `at` turns metres on it into pixels. */
  const carpet=(at,w,d,[field,border,motif])=>{
    const i=Math.min(w,d)*.1,rect=(k,color)=>poly([at(k,k),at(w-k,k),at(w-k,d-k),at(k,d-k)],color);
    const diamond=(x,y,a,b,color)=>poly([at(x-a,y),at(x,y-b),at(x+a,y),at(x,y+b)],color);
    const stepped=(x,y,a,b)=>{diamond(x,y,a,b,motif);diamond(x,y,a*.68,b*.68,border);diamond(x,y,a*.34,b*.34,CREAM)};
    rect(0,border);rect(i*.9,CREAM);rect(i*1.1,field);
    for(const [len,point] of [[w,(u,far)=>[u,far?d-i*.45:i*.45]],[d,(u,far)=>[far?w-i*.45:i*.45,u]]]){
      const count=Math.max(3,Math.round(len/(i*1.5)));
      for(let n=0;n<count;n++)for(const far of [0,1]){const [x,y]=point(len*(n+.5)/count,far);diamond(x,y,i*.3,i*.3,motif)}
    }
    const q=i*2.3;for(const x of [q,w-q])for(const y of [q,d-q])stepped(x,y,i*.95,i*.95);
    const long=w>=d,span=(long?w:d)-i*6.4,count=Math.max(1,Math.round(span/(Math.min(w,d)*.5)));
    for(let n=0;n<count;n++){const u=i*3.2+span*(n+.5)/count,a=span/count*.46,e=Math.min(w,d)*.29;long?stepped(u,d/2,a,e):stepped(w/2,u,e,a)}
  };
  ctx.clearRect(0,0,width,height);ctx.lineWidth=1;ctx.lineJoin='round';
  // Ground shadow, slab and floor
  ctx.save();ctx.shadowColor='rgba(60,30,12,.35)';ctx.shadowBlur=36;ctx.shadowOffsetY=18;poly([P(-THICK,-THICK,-.3),P(W+THICK,-THICK,-.3),P(W+THICK,D+THICK,-.3),P(-THICK,D+THICK,-.3)],'#b08a5c');ctx.restore();
  box({x:-THICK,y:-THICK,z:-.3,w:W+2*THICK,d:D+2*THICK,h:.3,color:'#c7a877'});
  poly([P(0,0,0),P(W,0,0),P(W,D,0),P(0,D,0)],'#ecdfc6');
  const plan=floorPlan(area,rooms);
  for(const r of plan.rooms){const color=FLOORS[r.type];if(color)poly([P(r.x,r.y,0),P(r.x+r.w,r.y,0),P(r.x+r.w,r.y+r.d,0),P(r.x,r.y+r.d,0)],color)}
  // One floor tile is exactly one square metre.
  ctx.strokeStyle='rgba(120,92,48,.34)';
  const line=(a,b)=>{ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()};
  if(W<80){for(let x=1;x<W;x++)line(P(x,0,0),P(x,D,0));for(let y=1;y<D;y++)line(P(0,y,0),P(W,y,0))}
  // Walls: the far ones stand full height, the ones between us and the flat sink to a kerb.
  const zal=plan.rooms.find(room=>room.type==='living'||room.type==='main');
  const sides=[
    {n:-cos,box:{x:-THICK,y:-THICK,w:W+2*THICK,d:THICK},len:W,at:(s,o,z)=>P(s,o,z),step:2.6,zal},
    {n:sin,box:{x:W,y:0,w:THICK,d:D},len:D,at:(s,o,z)=>P(W-o,s,z),step:3},
    {n:cos,box:{x:-THICK,y:D,w:W+2*THICK,d:THICK},len:W,at:(s,o,z)=>P(s,D-o,z),door:true},
    {n:-sin,box:{x:-THICK,y:0,w:THICK,d:D},len:D,at:(s,o,z)=>P(o,s,z),step:3}
  ].map(s=>({...s,up:smooth(-.12,.2,s.n)}));
  const wall=s=>{
    const h=.12+(WALL-.12)*s.up;box({...s.box,h,color:'#f8f6ef'},'#2b1a0e',[.97,.9,.93,.98]);
    if(s.up<.35)return;
    ctx.save();ctx.globalAlpha=smooth(.35,1,s.up);const top=v=>Math.min(v,h);
    if(s.door){const x=s.len*.5-.45;poly([s.at(x,0,0),s.at(x+.9,0,0),s.at(x+.9,0,top(2.1)),s.at(x,0,top(2.1))],'#a57a4a','#7d5a34')}
    else{const count=Math.max(1,Math.floor(s.len/s.step)),gap=s.len/count,ww=Math.min(1.5,gap*.62);
      // In the zal one window gives its place to a carpet on the wall, with a dombyra beside it. The room keeps its other windows.
      const hung=s.zal&&count>1?Math.max(0,Math.min(count-1,Math.round((s.zal.x+s.zal.w/2)/gap-.5))):-1;
      for(let i=0;i<count;i++){const a=gap*(i+.5)-ww/2,b=a+ww,m=(a+b)/2;
        if(i===hung){
          const size=Math.min(2.3,s.zal.w*.6,2*gap-ww-.5),x=Math.max(s.zal.x+.15,Math.min(s.zal.x+s.zal.w-.15-size,m-size/2)),low=.95,high=top(2.4);
          if(high-low<.5)continue;
          carpet((u,v)=>s.at(x+u,.02,high-v),size,high-low,[RED,'#22304f',GOLD]);
          const next=m+gap-ww/2,px=x+size+.34;
          if(i+1<count?px+.25<next:px+.25<s.len)if(px+.2<s.zal.x+s.zal.w){
            const body=Array.from({length:16},(_,k)=>{const t=k*Math.PI/8;return s.at(px+.16*Math.cos(t)*(1-.25*Math.sin(t)),.03,top(1.3+.25*Math.sin(t)))});
            ctx.strokeStyle=DARK;ctx.lineWidth=Math.max(1.5,.05*scale);line(s.at(px,.03,top(1.5)),s.at(px,.03,top(2.25)));ctx.lineWidth=1;
            poly(body,'#c98a4a',DARK);poly([s.at(px-.03,.03,top(1.33)),s.at(px,.03,top(1.3)),s.at(px+.03,.03,top(1.33)),s.at(px,.03,top(1.36))],DARK);
          }
          continue;
        }
        poly([s.at(a,.35,0),s.at(b,.35,0),s.at(b+.5,2.1,0),s.at(a+.5,2.1,0)],'rgba(255,250,214,.55)');
        poly([s.at(a,0,.95),s.at(b,0,.95),s.at(b,0,top(2.25)),s.at(a,0,top(2.25))],'#bfe3ee','#ffffff');
        ctx.strokeStyle='#ffffff';ctx.lineWidth=2;line(s.at(m,0,.95),s.at(m,0,top(2.25)));ctx.lineWidth=1}}
    ctx.restore();
  };
  sides.filter(s=>s.up>.02).sort((a,b)=>b.n-a.n).forEach(wall);
  // Partitions, furniture and a person for scale, far to near
  const things=(own??furniture(area,rooms)).map((item,index)=>({...item,...footprint(item),index}));
  const mark=(f,grow,color,edge)=>{const pts=[P(f.x-grow,f.y-grow,0),P(f.x+f.w+grow,f.y-grow,0),P(f.x+f.w+grow,f.y+f.d+grow,0),P(f.x-grow,f.y+f.d+grow,0)];ctx.lineWidth=2;poly(pts,color,edge);ctx.lineWidth=1};
  for(const f of things){
    if(held?.index===f.index)mark(f,.08,held.free?'rgba(219,161,54,.45)':'rgba(168,37,48,.4)',held.free?'#2b1a0e':'#a82530');
    else poly([P(f.x-.04,f.y-.04,0),P(f.x+f.w+.1,f.y-.04,0),P(f.x+f.w+.1,f.y+f.d+.1,0),P(f.x-.04,f.y+f.d+.1,0)],'rgba(60,45,20,.13)');
  }
  const inHand=held?.lifted?things.find(t=>t.index===held.index):null,standing=things.filter(t=>t!==inHand);
  // The person stands on the first free spot, looking from the entrance side.
  const person={figure:true,x:W*.42,y:Math.max(.2,D-.85),w:.4,d:.4};
  const blocked=spot=>standing.some(t=>overlaps(spot,t))||plan.walls.some(t=>overlaps(spot,t));
  search:for(let dy=.85;dy<D;dy+=.35)for(const dx of [.42,.5,.34,.6,.26,.7,.16]){
    const spot={x:W*dx,y:Math.max(.2,D-dy),w:.4,d:.4};
    if(!blocked(spot)){Object.assign(person,spot);break search}
  }
  const figure=()=>{const px=person.x+.2,py=person.y+.2,[fx,fy,k]=P(px,py,0),up=z=>P(px,py,z),limb=(z0,z1,wd,color)=>{ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineWidth=wd*k;const a=up(z0),c=up(z1);line(a,c)};
    ctx.fillStyle='rgba(60,45,20,.2)';ctx.beginPath();ctx.ellipse(fx,fy,.3*k,.17*k,0,0,7);ctx.fill();
    limb(.1,.8,.2,'#5a3320');limb(.85,1.25,.32,'#e08a2e');const h=up(1.6);ctx.fillStyle='#7a4a2c';ctx.beginPath();ctx.arc(h[0],h[1],.135*k,0,7);ctx.fill();ctx.lineWidth=1;ctx.lineCap='butt'};
  const partitions=plan.walls.map(q=>({...q,partition:true}));
  const show=(t,up=0)=>paintOrder(t.boxes,sin,cos,depthOf).forEach(q=>box({...q,z:q.z*t.grow+up,h:q.h*t.grow}));
  paintOrder([...standing,...partitions,person],sin,cos,depthOf).forEach(t=>{
    if(t.figure)return figure();
    if(t.partition)return box({...t,z:0,h:LOW,color:'#f3f0e6'},'#2b1a0e',[.95,.86,.9,.97]);
    show(t);
  });
  // The piece in hand hangs a little above the floor and in front of everything, so it is never lost behind a wall.
  if(inHand){ctx.save();ctx.globalAlpha=.92;show(inHand,.18);ctx.restore()}
  sides.filter(s=>s.up<=.02).forEach(wall);
  // Side lengths along the two near edges
  ctx.font='700 13px "Golos Text",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const pill=(x,y,text,back,ink)=>{const tw=ctx.measureText(text).width+18;ctx.fillStyle=back;ctx.beginPath();ctx.roundRect?ctx.roundRect(x-tw/2,y-12,tw,24,4):ctx.rect(x-tw/2,y-12,tw,24);ctx.fill();ctx.fillStyle=ink;ctx.fillText(text,x,y+.5)};
  // The name stands above the wall of the zal, and over the room itself when that wall is down.
  if(zal&&zalName){const up=sides[0].up,[x,y]=P(zal.x+zal.w/2,(zal.y+zal.d/2)*(1-up),1.9+(WALL+.38-1.9)*up);pill(x,y,zalName,'#2b1a0e',CREAM)}
  const label=(a,b,text)=>{ctx.strokeStyle='#2b1a0e';ctx.lineWidth=1.5;line(a,b);for(const p of [a,b]){ctx.fillStyle='#2b1a0e';ctx.beginPath();ctx.arc(p[0],p[1],2.5,0,7);ctx.fill()}
    pill((a[0]+b[0])/2,(a[1]+b[1])/2,text,'#fffdf8','#2b1a0e')};
  const ny=cos<0?D+.65:-.65,nx=sin>0?-.65:W+.65;
  label(P(0,ny,0),P(W,ny,0),meter(W));label(P(nx,0,0),P(nx,D,0),meter(D));
}
