// Each strand winds around a trefoil. The static mesh is drawn once;
// a much smaller second canvas shows light travelling along the paths.
function drawKnot(ctx, lightTheme) {
  const { sin, cos, hypot, PI } = Math;
  const tau = PI * 2;
  let seed = 95;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const xyz = (t) => [sin(t) + 2 * sin(2 * t), cos(t) - 2 * cos(2 * t), -1.18 * sin(3 * t)];
  const unit = (a) => a.map((v) => v / hypot(...a));
  const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  function rotate(a, b, r) {
    return [a * cos(r) - b * sin(r), a * sin(r) + b * cos(r)];
  }
  const tracks = [],
    sections = 800;
  for (let i = 0; i <= sections; i++) {
    const t = (tau * i) / sections,
      centre = xyz(t);
    const forward = unit(xyz(t + 0.0001).map((v, k) => v - centre[k]));
    const normal = unit(cross(forward, [0, 0, 1]));
    tracks.push({ centre, normal, side: cross(forward, normal), t });
  }
  function project(frame, phase, scale) {
    const { centre, normal, side, t } = frame;
    const a = phase + 2 * t + 0.27 * sin(6 * t);
    const r = (0.71 + 0.14 * sin(t * 5 + phase * 2) + 0.09 * cos(phase * 3)) * scale;
    let [x, y, z] = centre.map((v, k) => v + r * (normal[k] * cos(a) + side[k] * sin(a)));
    [y, z] = rotate(y, z, 0.23);
    [x, z] = rotate(x, z, -0.25);
    [x, y] = rotate(x, y, -0.8);
    return [312 + x * 79, 274 + y * 67, z];
  }
  ctx.globalCompositeOperation = lightTheme ? 'source-over' : 'lighter';
  const gold = lightTheme
    ? ['#9b4a00', '#bf6201', '#ee9000', '#844412']
    : ['#ff951c', '#ffbb2c', '#ffdc73', '#fff1ba'];
  const paths = [];
  for (let j = 0; j < 128; j++) {
    const phase = (tau * j) / 128;
    const points = tracks.map((f) => project(f, phase, 1));
    if (j % 4 === 0) paths.push(points);
    ctx.lineWidth = j % 9 === 0 ? 0.85 : 0.44;
    for (let i = 0; i < sections; i += 16) {
      const z = points[i][2];
      ctx.strokeStyle = gold[+(z > 0)];
      ctx.globalAlpha = (0.052 + (z + 2) * 0.024) * (j % 9 === 0 ? 2.1 : 1);
      ctx.beginPath();
      ctx.moveTo(points[i][0], points[i][1]);
      for (let k = i + 1; k <= i + 16; k++) ctx.lineTo(points[k][0], points[k][1]);
      ctx.stroke();
    }
    for (let i = j % 2; i < sections; i += 2) {
      const [x, y, z] = points[i];
      const intensity =
        (0.68 + 0.32 * sin(phase * 8 + tracks[i].t * 7)) *
        (0.64 + 0.36 * cos(tracks[i].t * 5 - phase * 2));
      const depth = Math.max(0.06, (z + 2.5) / 4.7);
      const size = 0.42 + depth * 0.82 + intensity * 0.92;
      ctx.globalAlpha = Math.min(1, 0.08 + depth ** 2 * 0.5 + intensity * depth * 0.7);
      ctx.fillStyle = gold[intensity + depth > 1.48 ? 3 : z > 0.56 ? 2 : z > -0.22 ? 1 : 0];
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
  for (let i = 0; i < 5800; i++) {
    const f = tracks[Math.floor(random() * sections)];
    const [x, y, z] = project(f, random() * tau, 1 + random() ** 3 * 1.45);
    const size = random() ** 3 * 1.6 + 0.36;
    ctx.globalAlpha = Math.min(
      0.9,
      (0.18 + random() * 0.6) *
        Math.max(0, Math.min(1, (310 - Math.abs(x - 330)) / 60, (281 - Math.abs(y - 280)) / 60))
    );
    ctx.fillStyle = gold[i % 3];
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;
  return paths;
}
