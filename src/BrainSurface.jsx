import React, { useEffect, useRef, useState, memo } from 'react';
import { colorMaps } from './colorMaps.js';
// Mesh coordinates must be in a shared anatomical coordinate system (x LR, y AP, z SI).
export function useResearchData(filename) {
  const [state, setState] = useState({ data: null, loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, loading: true });
    fetch(import.meta.env.BASE_URL + 'data/' + filename, { signal: controller.signal })
      .then(response => {
        if (!response.ok)
          throw new Error('Data unavailable');
        return response.json();
      })
      .then(data => setState({ data, loading: false }))
      .catch(error => {
        if (error.name !== 'AbortError')
          setState({ data: null, loading: false });
      });
    return () => controller.abort();
  }, [filename]);
  return state;
}
function shade(value, domain, light = 1) {
  if (!Number.isFinite(value))
    return '#d9d9d9';
  const [min, max, center] = domain;
  const t = center == null
    ? (value - min) / (max - min)
    : value <= center
      ? .5 * (value - min) / (center - min)
      : .5 + .5 * (value - center) / (max - center);
  const rgb = colorMaps.turbo[Math.round(255 * Math.max(0, Math.min(1, t)))];
  return `rgb(${rgb.map(channel => Math.round(channel * light)).join(',')})`;
}
const palette = Array.from({ length: 17 }, (_, i) => `rgb(${colorMaps.turbo[Math.round(i * 255 / 16)].join(',')})`);
function CanvasBrainSurface({ mesh, values, domain, selected, onSelect, title, parcels = {} }) {
  const canvas = useRef(null);
  const drag = useRef(null);
  const drawn = useRef([]);
  const [view, setView] = useState('L lateral');
  const [rotation, setRotation] = useState([0, 0]);
  const [hover, setHover] = useState(null);
  const [large, setLarge] = useState(false);
  const valid = mesh?.hemispheres?.L && mesh?.hemispheres?.R;
  const reset = () => { setRotation([0, 0]); setHover(null); };
  useEffect(() => {
    if (!valid || !canvas.current)
      return;
    const element = canvas.current;
    const ctx = element.getContext('2d');
    const w = element.width, h = element.height;
    ctx.clearRect(0, 0, w, h);
    const side = view[0];
    const { vertices, faces, parcelIds } = mesh.hemispheres[side];
    if (!vertices?.length || !faces?.length || !parcelIds)
      return;
    const center = [0, 1, 2].map(k => vertices.reduce((sum, v) => sum + v[k], 0) / vertices.length);
    const extent = Math.max(...[0, 1, 2].map(k => vertices.reduce((m, v) => Math.max(m, Math.abs(v[k] - center[k])), 0))) || 1;
    const a = rotation[0] + ((side === 'L') !== view.includes('medial') ? Math.PI : 0);
    const b = rotation[1];
    const scale = Math.min(w, h) * .43 / extent;
    const points = vertices.map(v => {
      const [x, y, z] = v.map((n, k) => n - center[k]);
      const u = y * Math.cos(a) - x * Math.sin(a);
      const d = x * Math.cos(a) + y * Math.sin(a);
      return [w / 2 + u * scale, h / 2 - (z * Math.cos(b) - d * Math.sin(b)) * scale, d * Math.cos(b) + z * Math.sin(b)];
    });
    const sorted = faces.map((face, i) => ({
      points: face.map(j => points[j]), id: String(parcelIds[i])
    })).sort((a, b) => a.points.reduce((s, p) => s + p[2], 0) - b.points.reduce((s, p) => s + p[2], 0));
    drawn.current = sorted.map(face => {
      const path = new Path2D();
      face.points.forEach(([x, y], i) => i === 0 ? path.moveTo(x, y) : path.lineTo(x, y));
      path.closePath();
      // Approximate directional lighting in the rotated camera coordinates.
      // Geometry and underlying parcel scores remain unchanged.
      const [p0, p1, p2] = face.points;
      const u = [p1[0] - p0[0], p1[1] - p0[1], (p1[2] - p0[2]) * scale];
      const v = [p2[0] - p0[0], p2[1] - p0[1], (p2[2] - p0[2]) * scale];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const norm = Math.hypot(...n) || 1;
      const light = .65 + .35 * Math.abs((.15 * n[0] - .35 * n[1] + .924 * n[2]) / norm);
      ctx.fillStyle = shade(values[face.id], domain, light);
      ctx.fill(path);
      ctx.strokeStyle = face.id === String(selected) ? '#292524' : ctx.fillStyle;
      ctx.lineWidth = face.id === String(selected) ? 1.5 : .45;
      ctx.stroke(path);
      return { path, id: face.id };
    });
  }, [mesh, valid, values, domain, selected, view, rotation, large]);
  function pick(event) {
    const el = canvas.current;
    const r = el.getBoundingClientRect();
    const x = (event.clientX - r.left) * el.width / r.width;
    const y = (event.clientY - r.top) * el.height / r.height;
    const ctx = el.getContext('2d');
    for (let i = drawn.current.length - 1; i >= 0; i--) {
      if (ctx.isPointInPath(drawn.current[i].path, x, y))
        return drawn.current[i].id;
    }
    return null;
  }
  if (!valid)
    return <p className="text-sm text-stone-600">Cortical surface mesh not available.</p>;
  return (<div className="min-w-0 rounded border border-stone-300 bg-white p-3">
    <p className="mb-3 text-sm font-semibold">
      {title}
    </p>
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-sm">View <select value={view} onChange={e => { setView(e.target.value); reset(); }}>
        {['L lateral', 'R lateral', 'L medial', 'R medial'].map(v => <option key={v}>
          {v}
        </option>)}
      </select></label>
      <button type="button" onClick={reset}>Reset view</button>
      <button type="button" onClick={() => setLarge(v => !v)}>
        {large ? 'Reduce map' : 'Enlarge map'}
      </button>
    </div>
    <canvas ref={canvas} width={large ? 1000 : 620} height={large ? 700 : 420} className="block w-full touch-none cursor-grab" tabIndex={0} aria-label="Rotatable cortical surface. Arrow keys rotate; use parcel selector to select a parcel." onKeyDown={e => {
      const delta = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key];
      if (delta) {
        e.preventDefault();
        setRotation(([a, b]) => [a + delta[0], b + delta[1]]);
      }
    }} onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => {
      if (!drag.current) {
        setHover(pick(e));
        return;
      }
      const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
      if (Math.abs(dx) + Math.abs(dy) > 1)
        drag.current.moved = true;
      drag.current.x = e.clientX;
      drag.current.y = e.clientY;
      setRotation(([a, b]) => [a + dx * .008, b + dy * .008]);
    }} onPointerUp={e => {
      if (drag.current && !drag.current.moved) {
        const id = pick(e);
        if (id !== null && id in parcels)
          onSelect(id);
      }
      drag.current = null;
    }} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => setHover(null)} />
    <p className="text-xs text-stone-600">Drag or use arrow keys to rotate · click to select a parcel</p>
    <p className="my-2 text-xs" aria-live="polite">
      {hover && parcels[hover] ? `${parcels[hover].name}: ${Number.isFinite(values[hover]) ? values[hover].toFixed(3) : 'unavailable'}` : 'Hover to inspect a parcel'}
    </p>
    <div className="h-2 rounded" style={{ background: `linear-gradient(to right, ${palette.join(',')})` }} />
    <div className="flex justify-between text-xs">
      <span>
        {domain[0].toFixed(2)}
      </span>
      {domain[2] != null && <span>
        {domain[2].toFixed(2)}
      </span>}
      <span>
        {domain[1].toFixed(2)}
      </span>
    </div>
  </div>);
}


// GPU renderer: upload geometry once per hemisphere, update only colors and
// camera uniforms during interaction. A separate picking pass preserves parcel IDs.
function createRenderer(element) {
  const gl = element.getContext('webgl', { alpha: false, antialias: true });
  if (!gl) throw new Error('WebGL unavailable');
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  }
  const vertex = compile(gl.VERTEX_SHADER, `
    attribute vec3 position, normal, color, identifier;
    uniform vec2 rotation, scale;
    uniform float depthScale;
    varying vec3 vColor, vId;
    vec3 rotate(vec3 p) {
      float a = rotation.x, b = rotation.y;
      float u = p.y*cos(a)-p.x*sin(a);
      float d = p.x*cos(a)+p.y*sin(a);
      return vec3(u, p.z*cos(b)-d*sin(b), d*cos(b)+p.z*sin(b));
    }
    void main() {
      vec3 p = rotate(position);
      vec3 n = normalize(rotate(normal));
      gl_Position = vec4(p.xy*scale, -p.z*depthScale, 1.0);
      float light = .65+.35*abs(dot(n, vec3(.15,.35,.924)));
      vColor = color*light;
      vId = identifier;
    }
  `);
  const fragment = compile(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec3 vColor, vId;
    uniform bool picking;
    void main() { gl_FragColor = vec4(picking ? vId : vColor, 1.0); }
  `);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffers = {};
  for (const name of ['position', 'normal', 'color', 'identifier']) {
    buffers[name] = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 0, 0);
  }
  const uniforms = Object.fromEntries(['rotation', 'scale', 'depthScale', 'picking'].map(name => [name, gl.getUniformLocation(program, name)]));
  const framebuffer = gl.createFramebuffer();
  const texture = gl.createTexture();
  const depth = gl.createRenderbuffer();
  let width = 0, height = 0, count = 0, extent = 1, ids = [], faceIds = [];
  const pixel = new Uint8Array(4);
  function upload(name, data, usage = gl.STATIC_DRAW) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  }
  function setMesh({ vertices, faces, parcelIds }) {
    const center = [0, 0, 0];
    for (const v of vertices) for (let k = 0; k < 3; k++) center[k] += v[k] / vertices.length;
    const centered = vertices.map(v => v.map((x, k) => x - center[k]));
    extent = 1;
    for (const v of centered) for (const x of v) extent = Math.max(extent, Math.abs(x));
    count = faces.length * 3;
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const identifiers = new Float32Array(count * 3);
    ids = [...new Set(parcelIds.map(String))];
    const lookup = new Map(ids.map((id, i) => [id, i + 1]));
    faceIds = parcelIds.map(String);
    faces.forEach((face, i) => {
      const [a, b, c] = face.map(j => centered[j]);
      const u = b.map((x, k) => x - a[k]);
      const v = c.map((x, k) => x - a[k]);
      const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
      const length = Math.hypot(...n) || 1;
      const code = lookup.get(faceIds[i]);
      const rgb = [(code & 255)/255, ((code >> 8) & 255)/255, ((code >> 16) & 255)/255];
      face.forEach((j, k) => {
        const offset = i*9+k*3;
        positions.set(centered[j], offset);
        normals.set(n.map(x => x/length), offset);
        identifiers.set(rgb, offset);
      });
    });
    upload('position', positions);
    upload('normal', normals);
    upload('identifier', identifiers);
  }
  function setColors(values, domain, selected) {
    const colors = new Float32Array(count * 3);
    const lookup = new Map();
    for (const id of ids) {
      const value = values[id];
      const [min, max, center] = domain;
      const t = center == null ? (value-min)/(max-min) : value <= center ? .5*(value-min)/(center-min) : .5+.5*(value-center)/(max-center);
      const rgb = id === String(selected) ? [41,37,36] : !Number.isFinite(value) ? [217,217,217] : colorMaps.turbo[Math.round(255*Math.max(0,Math.min(1,t)))];
      lookup.set(id, rgb.map(x => x/255));
    }
    faceIds.forEach((id, i) => {
      const rgb = lookup.get(id);
      for (let k=0; k<3; k++) colors.set(rgb, i*9+k*3);
    });
    upload('color', colors, gl.DYNAMIC_DRAW);
  }
  function draw(rotation, view, picking = false) {
    const w = element.width, h = element.height;
    if (picking && (width !== w || height !== h)) {
      width = w; height = h;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, picking ? framebuffer : null);
    gl.viewport(0,0,w,h);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.DITHER);
    gl.clearColor(picking ? 0 : 1, picking ? 0 : 1, picking ? 0 : 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const a = rotation[0] + ((view[0] === 'L') !== view.includes('medial') ? Math.PI : 0);
    const scale = Math.min(w,h)*.86/extent;
    gl.uniform2f(uniforms.rotation,a,rotation[1]);
    gl.uniform2f(uniforms.scale,scale/w,scale/h);
    gl.uniform1f(uniforms.depthScale,.5/extent);
    gl.uniform1i(uniforms.picking,picking ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES,0,count);
  }
  function pick(x,y,rotation,view) {
    if (x<0 || y<0 || x>=element.width || y>=element.height) return null;
    draw(rotation,view,true);
    gl.readPixels(x,element.height-1-y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    const code = pixel[0]+pixel[1]*256+pixel[2]*65536;
    return ids[code-1] ?? null;
  }
  function dispose() {
    Object.values(buffers).forEach(b => gl.deleteBuffer(b));
    gl.deleteProgram(program); gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture); gl.deleteRenderbuffer(depth);
  }
  return { setMesh, setColors, draw, pick, dispose };
}

function GPUBrainSurface({ mesh, values, domain, selected, onSelect, title, parcels = {} }) {
  const canvas = useRef(null);
  const renderer = useRef(null);
  const rotation = useRef([0,0]);
  const drag = useRef(null);
  const frame = useRef(0);
  const hoverFrame = useRef(0);
  const [view, setView] = useState('L lateral');
  const [hover, setHover] = useState(null);
  const [large, setLarge] = useState(false);
  const [failed, setFailed] = useState(false);
  const valid = Boolean(mesh?.hemispheres?.L && mesh?.hemispheres?.R);
  function redraw() {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      renderer.current?.draw(rotation.current,view);
    });
  }
  useEffect(() => {
    if (!valid || failed || !canvas.current) return;
    const element = canvas.current;
    const lost = () => setFailed(true);
    element.addEventListener('webglcontextlost',lost);
    try { renderer.current = createRenderer(element); }
    catch (error) { console.warn('Using CPU cortical renderer:',error); setFailed(true); }
    return () => {
      element.removeEventListener('webglcontextlost',lost);
      cancelAnimationFrame(frame.current); cancelAnimationFrame(hoverFrame.current);
      frame.current = 0; hoverFrame.current = 0;
      renderer.current?.dispose(); renderer.current = null;
    };
  },[valid,failed]);
  useEffect(() => {
    if (!renderer.current) return;
    renderer.current.setMesh(mesh.hemispheres[view[0]]);
    // Color buffer is filled by the following effect before drawing.
  },[mesh,view,valid,failed]);
  useEffect(() => {
    if (!renderer.current) return;
    renderer.current.setColors(values,domain,selected);
    cancelAnimationFrame(frame.current); frame.current = 0;
    redraw();
  },[mesh,view,valid,failed,values,domain,selected,large]);
  function reset() { rotation.current = [0,0]; setHover(null); redraw(); }
  function coordinates(event) {
    const el = canvas.current, rect = el.getBoundingClientRect();
    return [Math.floor((event.clientX-rect.left)*el.width/rect.width),Math.floor((event.clientY-rect.top)*el.height/rect.height)];
  }
  function pick(point) { return renderer.current?.pick(...point,rotation.current,view) ?? null; }
  if (failed) return <CanvasBrainSurface {...{mesh,values,domain,selected,onSelect,title,parcels}} />;
  if (!valid) return <p className="text-sm text-stone-600">Cortical surface mesh not available.</p>;
  return (
    <div className="min-w-0 rounded border border-stone-300 bg-white p-3">
      <p className="mb-3 text-sm font-semibold">{title}</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm">View <select value={view} onChange={e => { rotation.current=[0,0]; setHover(null); setView(e.target.value); }}>
          {['L lateral','R lateral','L medial','R medial'].map(v => <option key={v}>{v}</option>)}
        </select></label>
        <button type="button" onClick={reset}>Reset view</button>
        <button type="button" onClick={() => setLarge(v => !v)}>{large ? 'Reduce map' : 'Enlarge map'}</button>
      </div>
      <canvas ref={canvas} width={large ? 1000 : 620} height={large ? 700 : 420}
        className="block w-full touch-none cursor-grab" tabIndex={0}
        aria-label="Rotatable cortical surface. Arrow keys rotate; click to select a parcel."
        onKeyDown={e => {
          const delta = {ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key];
          if (delta) { e.preventDefault(); rotation.current = rotation.current.map((x,i) => x+delta[i]); redraw(); }
        }}
        onPointerDown={e => {
          cancelAnimationFrame(hoverFrame.current); hoverFrame.current=0;
          drag.current={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={e => {
          const d=drag.current;
          if (d) {
            if (Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>3) d.moved=true;
            if (d.moved) {
              rotation.current=[rotation.current[0]+(e.clientX-d.x)*.008,rotation.current[1]+(e.clientY-d.y)*.008];
              redraw();
            }
            d.x=e.clientX; d.y=e.clientY;
          } else if (!hoverFrame.current) {
            const point=coordinates(e);
            hoverFrame.current=requestAnimationFrame(() => { hoverFrame.current=0; setHover(pick(point)); });
          }
        }}
        onPointerUp={e => {
          if (drag.current && !drag.current.moved) {
            const id=pick(coordinates(e));
            if (id!==null && id in parcels) onSelect(id);
          }
          drag.current=null;
        }}
        onPointerCancel={() => {drag.current=null;}}
        onPointerLeave={() => {cancelAnimationFrame(hoverFrame.current); hoverFrame.current=0; setHover(null);}}
      />
      <p className="text-xs text-stone-600">Drag or use arrow keys to rotate · click to select a parcel</p>
      <p className="my-2 text-xs" aria-live="polite">{hover && parcels[hover] ? `${parcels[hover].name}: ${Number.isFinite(values[hover]) ? values[hover].toFixed(3) : 'unavailable'}` : 'Hover to inspect a parcel'}</p>
      <div className="h-2 rounded" style={{background:`linear-gradient(to right, ${palette.join(',')})`}} />
      <div className="flex justify-between text-xs"><span>{domain[0].toFixed(2)}</span>{domain[2]!=null && <span>{domain[2].toFixed(2)}</span>}<span>{domain[1].toFixed(2)}</span></div>
    </div>
  );
}

export default memo(GPUBrainSurface);
