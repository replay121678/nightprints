// The same knife marks are set in paper coordinates and in the canvas atlas.
// All silhouettes are filled paths. A stroke is reserved for a cut of even width.
export const shape = (d, tone = 'ink', width = 0) => ({ d, tone, width });
export const light = (d, width) => shape(d, 'light', width);
export const place = (paths, x, y, sx = 1, sy = sx, angle = 0) => ({ paths, x, y, sx, sy, angle });

export function printCut(paths, palette) {
  return paths.map(({d, tone, width, paths: children, x, y, sx, sy, angle}) => {
    if (children) return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${sx} ${sy})">${printCut(children, palette)}</g>`;
    const paint = palette[tone];
    const color = width ? `fill="none" stroke="${paint}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"` : `fill="${paint}"`;
    return `<path ${color} d="${d}"/>`;
  }).join('');
}

export function carve(ctx, paths, palette) {
  for (const {d, tone, width, paths: children, x, y, sx, sy, angle} of paths) {
    if (children) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle * Math.PI / 180);
      ctx.scale(sx,sy);
      carve(ctx,children,palette);
      ctx.restore();
    } else if (width) {
      ctx.strokeStyle = palette[tone];
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.lineWidth = width;
      ctx.stroke(new Path2D(d));
    } else {
      ctx.fillStyle = palette[tone];
      ctx.fill(new Path2D(d));
    }
  }
}
