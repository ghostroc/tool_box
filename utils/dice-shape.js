// Convex hulls are computed once for the small standard solids. Store ordered
// polygons so a projected face can be shaded without WebGL or CSS 3D support.
const meshes = new Map();
const sub = (a,b) => a.map((v,i) => v-b[i]);
const dot = (a,b) => a.reduce((sum,v,i) => sum+v*b[i],0);
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
const unit = v => v.map(n => n/Math.hypot(...v));
const center = points => points.reduce((a,p) => a.map((n,i) => n+p[i]/points.length),[0,0,0]);

function hull(vertices) {
  const planes = new Map();
  for (let i=0; i<vertices.length; i++) for (let j=i+1; j<vertices.length; j++) for (let k=j+1; k<vertices.length; k++) {
    const a = vertices[i];
    const normal = cross(sub(vertices[j],a),sub(vertices[k],a));
    const distances = vertices.map(p => dot(normal,sub(p,a)));
    if (distances.some(d => d>1e-7) && distances.some(d => d< -1e-7)) continue;
    const indices = vertices.map((_,n)=>n).filter(n => Math.abs(distances[n])<1e-7);
    planes.set(indices.join(','), indices.map(n=>vertices[n]));
  }
  return Array.from(planes.values(), face => {
    const c = center(face), u = unit(sub(face[0],c)), v = cross(unit(c),u);
    const angle = p => Math.atan2(dot(p,v),dot(p,u));
    return face.sort((a,b) => angle(a)-angle(b));
  });
}

function standardMesh(count) {
  const signs = [-1,1], vertices = [];
  if (count === 4 || count === 6) {
    for (const x of signs) for (const y of signs) for (const z of signs) {
      if (count === 6 || x*y*z === 1) vertices.push([x,y,z]);
    }
  } else if (count === 8) {
    for (const sign of signs) vertices.push([sign,0,0],[0,sign,0],[0,0,sign]);
  } else if (count === 10) {
    // The dual of a pentagonal antiprism has ten congruent kite faces.
    for (let i=0; i<10; i++) vertices.push([Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5),i%2 ? -.52 : .52]);
    return hull(hull(vertices).map(face => {
      const c = center(face);
      const normal = unit(cross(sub(face[1],face[0]),sub(face[2],face[0])));
      return normal.map(n => n/dot(c,normal));
    }));
  } else {
    const phi = (1+Math.sqrt(5))/2;
    for (const u of signs) for (const v of signs) {
      vertices.push([0,u,v*phi],[u,v*phi,0],[v*phi,0,u]);
    }
    const triangles = hull(vertices);
    return count === 20 ? triangles : hull(triangles.map(center));
  }
  return hull(vertices);
}

export function dieMesh(count) {
  if (meshes.has(count)) return meshes.get(count);
  let mesh;
  if ([4,6,8,10,12,20].includes(count)) mesh = standardMesh(count);
  else {
    // D2 has two playable coin surfaces. D3 uses the long sides of a
    // triangular prism, with two unnumbered ends added when drawing.
    const sides = count === 2 ? 24 : count === 3 ? 3 : count-1;
    const ring = Array.from({length:sides}, (_,i) => {
      const angle = i*2*Math.PI/sides;
      return [Math.cos(angle),Math.sin(angle),count === 2 ? 0 : count === 3 ? -1.35 : -.45];
    });
    if (count === 2) mesh = [ring,ring.slice().reverse()];
    else if (count === 3) {
      const back = ring.map(([x,y]) => [x,y,1.35]);
      mesh = ring.map((vertex,i) => [vertex,ring[(i+1)%sides],back[(i+1)%sides],back[i]]);
    } else {
      const tip = [0,0,1];
      mesh = [ring,...ring.map((vertex,i) => [vertex,ring[(i+1)%sides],tip])];
    }
  }
  meshes.set(count,mesh);
  return mesh;
}

// Face-local coordinates keep each engraving attached to its polygon through a roll.
const layouts = new Map();
const neg = v => v.map(n => -n);
const along = (a, b, t) => a.map((v, i) => v + t * b[i]);

function faceLayout(count) {
  if (layouts.has(count)) return layouts.get(count);
  const mesh = dieMesh(count).slice();
  if (count === 3) mesh.push(mesh.map(face => face[0]), mesh.map(face => face[3]));
  const faces = mesh.map((vertices, i) => {
    const origin = center(vertices);
    let normal = unit(cross(sub(vertices[1], vertices[0]), sub(vertices[2], vertices[0])));
    if (dot(normal, origin) < 0) normal = neg(normal);
    const points = vertices.slice();
    if (dot(normal, cross(sub(points[1], points[0]), sub(points[2], points[0]))) < 0) points.reverse();
    let right = unit(sub(points[0], points[1]));
    if (count === 10) {
      const tip = points.find(p => Math.hypot(...p) > 1.5);
      right = unit(cross(normal, sub(tip, origin)));
    }
    const down = cross(normal, right);
    const radius = Math.min(...points.map((p, j) => {
      const edge = unit(sub(points[(j+1) % points.length], p));
      return dot(cross(edge, sub(origin, p)), normal);
    }));
    return { normal, right, down, origin, radius, points, value: i < count ? i + 1 : null };
  });
  // Pair opposite faces so e.g. opposite sides of a D6 always add to seven.
  if ([6,8,10,12,20].includes(count)) {
    let low = 1;
    for (const face of faces) {
      const opposite = faces.find(f => dot(face.normal, f.normal) < -.99999);
      if (opposite && face.value < opposite.value) {
        face.value = low;
        opposite.value = count + 1 - low++;
      }
    }
  }
  const layout = { faces, byValue: new Map(faces.map(f => [f.value, f])) };
  layouts.set(count, layout);
  return layout;
}

function restingView(count, face) {
  const { right, down, normal } = face;
  const angles = {
    2: [.24, .16], 3: [.24, .16], 4: [.68, -.22], 6: [.48, .39],
    8: [.33, .16], 10: [.24, .32], 12: [.24, .16], 20: [.095, .065],
  };
  const [turn, tilt] = angles[count] || [.7 / count, .5 / count];
  const x = along(right.map(v => v*Math.cos(turn)), normal, -Math.sin(turn));
  const z = along(normal.map(v => v*Math.cos(turn)), right, Math.sin(turn));
  const y = along(down.map(v => v*Math.cos(tilt)), z, Math.sin(tilt));
  return [x, y, cross(x, y)];
}

// Interpolate orthonormal camera frames, including a full turn about a diagonal.
function rollingView(start, end, progress) {
  const t = 1 - (1 - progress) ** 1.55;
  const delta = end.map(row => start.map(axis => dot(row, axis)));
  const angle = Math.acos(Math.max(-1, Math.min(1, (delta[0][0]+delta[1][1]+delta[2][2]-1)/2)));
  let axis = [delta[2][1]-delta[1][2], delta[0][2]-delta[2][0], delta[1][0]-delta[0][1]];
  if (angle < 1e-6) axis = [.8,1,.36];
  else if (Math.PI - angle < 1e-6) {
    // A half turn has no skew. The longest column of R + I gives its axis.
    axis = delta.map((row,i) => row.map((v,j) => v + Number(i === j)))
      .sort((a,b) => dot(b,b) - dot(a,a))[0];
  }
  axis = unit(axis);
  const spin = (2 * Math.PI + angle) * t;
  return start.map((_, i) => {
    const v = [0,0,0];
    v[i] = 1;
    const rotated = along(v.map(n => n*Math.cos(spin)), cross(v, axis), Math.sin(spin));
    const row = along(rotated, axis, dot(axis,v)*(1-Math.cos(spin)));
    return start[0].map((_, j) => row.reduce((sum, coefficient, k) => sum + coefficient*start[k][j], 0));
  });
}

export function projectDie(count, result = 1, progress = 1, previous = 1) {
  const { faces, byValue } = faceLayout(count);
  const end = restingView(count, byValue.get(result) || faces[0]);
  const view = progress >= 1 ? end : rollingView(restingView(count, byValue.get(previous) || faces[0]), end, progress);
  const rotate = v => view.map(axis => dot(axis, v));
  const visible = [];
  for (const face of faces) {
    const normal = rotate(face.normal);
    if (normal[2] <= .001) continue;
    visible.push({ face, normal, points: face.points.map(rotate) });
  }
  if (!visible.length) return [];
  const points = visible.flatMap(f => f.points);
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs)-left, height = Math.max(...ys)-top;
  const scale = 90 / Math.max(width, height);
  const project = ([x,y]) => [50+(x-left-width/2)*scale, 50+(y-top-height/2)*scale];
  return visible.map(({ face, normal, points }) => {
    const [a,b] = rotate(face.right), [c,d] = rotate(face.down);
    const origin = rotate(face.origin);
    return {
      value: face.value, facing: normal[2], light: dot(normal, [-.46,-.62,.63]),
      points: points.map(project), radius: face.radius * scale,
      transform: [a,b,c,d,...project(origin)],
    };
  }).sort((a,b) => a.facing - b.facing);
}
