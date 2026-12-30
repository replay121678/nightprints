import { draw } from '../open/prints.js';

// stories.js imports this small canvas transform from the old town scene.
// The night page needs its cuts without the old inlays and tile meshes.
export function upright(c,x,y,vertical,paint) {
  draw(c,x,y,1,1,()=>{
    if(vertical) c.rotate(-Math.PI/2);
    paint();
  });
}
