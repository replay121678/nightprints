import {point} from './streets.js';
import {drawingContext} from '../flat-board/stock.js';

// Each district owns one set of canvases. The resize path replaces the
// district, so a new sheet can never inherit a crop from the old view.
const sheets=new WeakMap();
export function stock(c,{map}) {
  sheets.set(map,{paper:c});
}

// On iOS the backing stores can outlive their map by several resizes.
export function releaseWalk(map) {
  const s=sheets.get(map);
  if(!s?.ground)return;
  s.ground.width=s.front.width=0;
  s.ground=s.front=s.walk=null;
  s.last=undefined;
}

export function plane(c,{map},name) {
  const s=sheets.get(map);
  if(!s)return;
  if(s.ground) {
    // A turn, undo or landing after a walk. Restore the dry master before
    // drawing the new corners. This also handles an interrupted voyage.
    const {paper,ground}=s;
    paper.save();paper.resetTransform();paper.drawImage(ground,0,0);paper.restore();
    for(const layer of [s.land,s.doors,s.jade]) {
      layer.width=ground.width;layer.height=ground.height;
      layer.getContext('2d').setTransform(paper.getTransform());
    }
    releaseWalk(map);
  }
  s[name]=c.canvas;
}

export function prepareWalk(c,{map},walk,paint,people) {
  const s=sheets.get(map);
  if(s.walk!==walk) {
    const {paper,land,doors,jade}=s;
    const copy=()=>{
      const ctx=drawingContext(paper.canvas.cloneNode());
      ctx.setTransform(paper.getTransform());
      return ctx;
    };
    let ground,top;
    try {
      ground=copy();top=copy();
      ground.save();ground.resetTransform();ground.drawImage(paper.canvas,0,0);ground.restore();
      paper.save();
      try {
        paper.resetTransform();paper.drawImage(land,0,0);
        paper.setTransform(c.getTransform());
        paper.lineJoin=paper.lineCap=top.lineJoin=top.lineCap='round';
        paint(paper,top);
      } finally {
        paper.restore();
      }
      top.resetTransform();
      top.drawImage(doors,0,0);top.drawImage(jade,0,0);
      top.setTransform(c.getTransform());
      people(top);
    } catch(error) {
      if(ground&&top) {
        paper.save();paper.resetTransform();paper.drawImage(ground.canvas,0,0);paper.restore();
      }
      if(ground)ground.canvas.width=0;
      if(top)top.canvas.width=0;
      throw error;
    }
    s.front=top.canvas;s.ground=ground.canvas;s.walk=walk;
    // The page always exposes the same list of sources. Release the
    // inactive backing stores, leaving a valid transparent pixel each.
    for(const layer of [land,doors,jade])layer.width=layer.height=1;
  }
  return s.front;
}

// Trace only the length that could hit the current wet patch. Look all
// the way back along the route in case it doubles back into that patch.
export function wetPatch(c,{map},r,f) {
  const s=sheets.get(map),previous=s.last;
  s.last=f.d;
  if(previous===undefined)return {from:0,rect:[0,0,c.canvas.width,c.canvas.height]};
  const [x,y]=point(r,f.d);
  // Allow for the 111-unit refresh radius, caps, shadow and rounding.
  const radius=151+Math.abs(f.d-previous);
  let i=0;
  while(i<r.points.length-1&&r.lengths[i]<f.d) {
    const [u,v]=r.points[i];
    if(Math.abs(x-u)<radius&&Math.abs(y-v)<radius)break;
    i++;
  }
  const {a,d}=c.getTransform();
  return {from:r.lengths[Math.max(0,i-1)],rect:[
    Math.floor((x-radius)*a),Math.floor((y-radius)*d),
    Math.ceil(2*radius*a)+1,Math.ceil(2*radius*d)+1
  ]};
}
