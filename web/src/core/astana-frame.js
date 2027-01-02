// The piece of Astana the home page shows. The drawn map (scripts/astana-map.mjs) and the dots on it use this one frame.
const WEST=71.235,EAST=71.565,SOUTH=51.035,NORTH=51.205,WIDTH=1000;
/** At this latitude a degree of longitude is shorter than a degree of latitude. */
const SQUEEZE=Math.cos((SOUTH+NORTH)/2*Math.PI/180);
const SCALE=WIDTH/(EAST-WEST);
export const FRAME={west:WEST,east:EAST,south:SOUTH,north:NORTH,width:WIDTH,height:Math.round((NORTH-SOUTH)*SCALE/SQUEEZE)};
/** Longitude and latitude to a point of the picture. */
export const place=(lon,lat)=>[(lon-WEST)*SCALE,(NORTH-lat)*SCALE/SQUEEZE];
