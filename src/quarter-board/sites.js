import {plan} from './survey.js';

// Sites are offsets from the actual address, in the coordinate system
// of the woodblock. The upright prints change aspect on the long sheet.
export function sites(vertical,today) {
  function at(day,name,id,dx,dy,w,h,scale=1,mirror=1) {
    const [u,v]=plan[id];
    return {day,name,id,x:u+dx,y:v+dy,scale,mirror,
      rx:Math.ceil(scale*(vertical?h:w)),ry:Math.ceil(scale*(vertical?w:h))};
  }
  const bridge=vertical?.79:today===3?1.04:.89;
  return [
    at(1,'well','P7',vertical?-71:-7,vertical?-125:-102,96,60,vertical?.82:.90),
    at(2,'shutters','K2',48,99,111,54,vertical?.65:.81),
    at(3,'over','I4',vertical?-81:-64,vertical?-81:-40,57,54,bridge,-1),
    at(3,'under','I4',vertical?95:72,vertical?98:74,57,54,bridge),
    at(4,'bench','H7',152,vertical?154:142,133,107,vertical?.95:today===4?1.08:.94),
    at(5,'jars','E3',53,vertical?-84:-75,86,47,vertical?.71:.88),
    at(5,'pines','M7',17,-85,89,66,vertical?.66:.84),
    at(6,'steps','L5',-8,109,82,68,.95),
    at(7,'letter','D7',vertical?66:77,16,64,62,.82),
    at(8,'home','A8',vertical?45:41,vertical?-24:-83,94,92,vertical?.84:1)
  ];
}
