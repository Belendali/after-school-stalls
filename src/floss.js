import { T, TAU, R, ran, vec, group, cl, mix, smooth } from './kit.js'

// The first coordinate is the turn that deposited this fibre. An added
// flavour paints only future turns. The second coordinate winds about the stick.
const vertex = `
  uniform float amount, pixels;
  attribute vec3 dye;
  attribute float seed;
  varying vec4 ink;
  void main(){
    float f=max(.001,amount);
    float v=clamp(position.x/f,0.,1.);
    float a=position.y;
    float r=position.z;
    float h=1.-2.*v;
    float curve=pow(max(0.,1.-pow(abs(h),2.32)),.435);
    float tube=4.+89.*pow(f,.79);
    float bulge=sin(a*3.+v*8.)*.046+cos(a*5.-v*13.)*.029+sin(a*11.+v*27.)*.014;
    float fold=sin(29.*v+a*2.+sin(3.*a+v*6.)*.38);
    float width=tube*r*curve*(1.+bulge+.039*fold+h*.052);
    float y=(24.+98.*pow(f,.78))*h;
    y+=curve*sqrt(f)*(13.*sin(a+v*4.)+3.2*cos(3.*a-v*11.)+2.*sin(6.*a+v*17.));
    vec3 xyz=vec3(cos(a)*width,y,sin(a)*width);
    vec3 n=normalize(normalMatrix*vec3(cos(a)*curve,h*1.12,sin(a)*curve));
    float lit=dot(n,vec3(-.56,.73,.36));
    float edge=1.-abs(n.z);
    float irregular=sin(a*9.+v*33.)*.026+.028*fold+.048*bulge;
    float tint=clamp(.24+lit*.19+edge*.18+irregular+.15*seed,.12,.88);
    vec3 color=mix(dye,vec3(1.,.995,.99),tint);
    float density=.93+min(.075,.15*lit)+irregular;
    color*=density;
    float alpha=1.;
    #ifdef STRAND
      float facing=smoothstep(-.14,.29,n.z);
      color=mix(color,vec3(1.,.99,.974),.44+seed*.45);
      alpha=(.075+.165*seed)*mix(.14,1.,facing);
      alpha*=mix(1.32,.81,smoothstep(.05,.55,f));
    #else
      float size=mix(3.,16.,pow(f,.55))*(.55+seed*.85);
      gl_PointSize=max(1.,size*pixels);
      alpha=mix(.55,.25,seed)*mix(.6,1.,smoothstep(.03,.16,f));
    #endif
    ink=vec4(color,alpha);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(xyz,1.);
  }`
const fragment = `
  varying vec4 ink;
  void main(){
    float a=ink.a;
    #ifndef STRAND
      vec2 c=2.*gl_PointCoord-1.;
      float d=dot(c,c);
      if(d>=1.)discard;
      a*=(1.-d)*(1.-d);
    #endif
    gl_FragColor=vec4(ink.rgb,a);
  }`

// Same envelope in local bamboo coordinates for the live threads and sugar crystals.
export function surface(p, v, a, r = 1, out = vec()) {
  const h = 1 - 2 * v,
    curve = Math.max(0, 1 - Math.abs(h) ** 2.32) ** 0.435
  const fold = Math.sin(29 * v + a * 2 + Math.sin(3 * a + v * 6) * 0.38)
  const ripple =
    0.046 * Math.sin(3 * a + v * 8) +
    0.029 * Math.cos(a * 5 - v * 13) +
    0.014 * Math.sin(a * 11 + v * 27)
  const radius =
    (4 + 89 * p ** 0.79) * r * curve * (1 + ripple + 0.039 * fold + h * 0.052)
  const y =
    (24 + 98 * p ** 0.78) * h +
    curve *
      Math.sqrt(p) *
      (13 * Math.sin(a + v * 4) +
        3.2 * Math.cos(3 * a - v * 11) +
        2 * Math.sin(6 * a + v * 17))
  return out.set(Math.cos(a) * radius, y, Math.sin(a) * radius)
}

function fibres(cloud, uniforms, strands) {
  const count = strands ? 1550 : 22100,
    steps = strands ? 15 : 0,
    per = strands ? steps * 2 : 1
  const length = count * per
  const positions = new Float32Array(length * 3),
    seeds = new Float32Array(length)
  let n = 0
  for (let i = 0; i < count; i++) {
    const u = (i + R()) / count,
      angle = ran(0, TAU),
      seed = R()
    if (!strands) {
      const radius = R() < 0.66 ? R() ** 0.34 : ran(0.86, 1.074)
      positions.set([u, angle, radius], n * 3)
      seeds[n++] = seed
      continue
    }
    const span = ran(0.51, 2.37),
      rad = R() < 0.11 ? ran(1.025, 1.082) : ran(0.931, 1.025),
      slope = ran(-0.032, 0.035)
    for (let j = 0; j < per; j++) {
      const f = Math.ceil(j * 0.5) / steps
      const a = angle + span * f
      const offset =
        (slope * (f - 0.5) +
          Math.sin(a * 3 + i) * 0.012 +
          Math.sin(a * 8 - i) * 0.003) *
        Math.min(1, u * 12)
      positions.set(
        [cl(u + offset, 0.0001, 0.9999), a, rad + 0.02 * Math.sin(a * 4 + i)],
        n * 3,
      )
      seeds[n++] = seed
    }
  }
  const geo = new T.BufferGeometry(),
    dye = new T.BufferAttribute(new Uint8Array(length * 3), 3, true)
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  geo.setAttribute('seed', new T.BufferAttribute(seeds, 1))
  geo.setAttribute('dye', dye)
  const m = new T.ShaderMaterial({
    uniforms,
    defines: strands ? { STRAND: 1 } : {},
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
  })
  const o = strands ? new T.LineSegments(geo, m) : new T.Points(geo, m)
  o.renderOrder = strands ? 5 : 4
  o.frustumCulled = false
  cloud.add(o)
  return {
    o,
    layer(start, col) {
      const a = dye.array
      for (let j = Math.floor(start * count) * per * 3; j < a.length; j += 3) {
        a[j] = (col >> 16) & 255
        a[j + 1] = (col >> 8) & 255
        a[j + 2] = col & 255
      }
      dye.needsUpdate = true
    },
    reveal(p) {
      geo.setDrawRange(0, Math.floor(p * count) * per)
    },
  }
}
export function spunSugar(stick) {
  const body = group(stick)
  const uniforms = { amount: { value: 0 }, pixels: { value: 1 } }
  const volume = fibres(body, uniforms, false),
    hairs = fibres(body, uniforms, true)
  const resolution = new T.Vector2()
  volume.o.onBeforeRender = (renderer, scene, cam) => {
    uniforms.pixels.value =
      renderer.getDrawingBufferSize(resolution).y *
      cam.projectionMatrix.elements[5] *
      0.5 *
      body.scale.x
  }
  return {
    body,
    layer(at, col) {
      volume.layer(at, col)
      hairs.layer(at, col)
    },
    tick(p, rot, bites, bounce) {
      body.visible = p > 0.001 && bites < 5
      const k = 1 - bites * 0.154
      const squash = Math.sin(bounce * Math.PI)
      body.scale.set(k * (1 + 0.05 * squash), k * (1 - 0.105 * squash), k)
      body.rotation.y = rot
      body.position.y = 31 * (1 - p) - bites * 7
      volume.reveal(p)
      hairs.reveal(p)
      uniforms.amount.value = p
    },
  }
}

// Each stream arcs out of a spinner vent, narrows into a tangent and
// continues around the growing cloud. The last threads stretch and let go in turn.
export function feed(g, m, body) {
  const count = 49,
    steps = 36
  const geometry = new T.BufferGeometry()
  const coords = new T.BufferAttribute(
    new Float32Array(count * steps * 6),
    3,
  ).setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(coords.array.length), 3)
  geometry.setAttribute('position', coords)
  geometry.setAttribute('color', colors)
  const material = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  })
  const o = new T.LineSegments(geometry, material)
  o.frustumCulled = false
  o.renderOrder = 3
  g.add(o)
  const a = vec(),
    b = vec(),
    p = vec(),
    last = vec()
  const inv = new T.Matrix4(),
    mat = new T.Matrix4(),
    machine = new T.Matrix4(),
    col = new T.Color()
  let prev
  return (t, am, rot, pour, lift, drive, dye) => {
    o.visible = body.parent.visible && pour > 0.22 && lift < 0.99
    if (!o.visible) return
    if (dye !== prev) {
      prev = dye
      for (let j = 0; j < count; j++) {
        col.setHex(dye).lerp(new T.Color(0xfff9f7), 0.32 + (j % 6) * 0.11)
        for (let n = j * steps * 2; n < (j + 1) * steps * 2; n++)
          colors.setXYZ(n, col.r, col.g, col.b)
      }
      colors.needsUpdate = true
    }
    g.updateWorldMatrix(true, false)
    m.updateWorldMatrix(false, false)
    body.updateWorldMatrix(true, false)
    inv.copy(g.matrixWorld).invert()
    machine.multiplyMatrices(inv, m.matrixWorld)
    mat.multiplyMatrices(inv, body.matrixWorld)
    material.opacity = (0.31 + 0.28 * drive) * smooth((pour - 0.22) * 3)
    const side = Math.tanh(body.parent.position.x / 34)
    let at = 0
    for (let j = 0; j < count; j++) {
      const k = j * 2.39996,
        vent = t * 2.25 + k,
        wind = t * 5.2 + k
      const split = smooth((lift - 0.25 - (j % 11) * 0.039) / 0.25)
      if (split >= 1) continue
      a.set(Math.cos(vent) * 42, 2, Math.sin(vent) * 42).applyMatrix4(machine)
      const v = cl(
        0.53 +
          am * 0.28 +
          0.13 * Math.sin(k + rot * 0.6) +
          0.056 * Math.sin(wind),
        0.24,
        0.966,
      )
      const start = Math.PI * 0.5 + side * 1.32 + rot + 0.31 * Math.sin(k + t)
      surface(am, v, start, 1, b).applyMatrix4(mat)
      for (let n = 0; n <= steps; n++) {
        if (n <= 20) {
          const u = split + ((1 - split) * n) / 20,
            curve = Math.sin(u * Math.PI)
          p.copy(a).lerp(b, u)
          p.x +=
            curve *
            (13 * Math.sin(vent + 2 * u) -
              side * 19 +
              4 * Math.sin(7 * u + wind))
          p.y +=
            curve *
            ((10 + 12 * Math.sin(wind * 0.54)) * (1 - lift) +
              3.2 * Math.cos(wind + u * 5) -
              10 * lift)
          p.z += curve * 13 * Math.sin(vent + u * 6)
        } else {
          const u = (n - 20) / 16
          surface(
            am,
            v - 0.12 * u + 0.014 * Math.sin(u * 4 + k) * u,
            start - side * u * (1.49 + 0.41 * Math.sin(k)),
            1 + 0.023 * Math.sin(4 * u + k),
            p,
          ).applyMatrix4(mat)
        }
        if (n) {
          coords.setXYZ(at++, last.x, last.y, last.z)
          coords.setXYZ(at++, p.x, p.y, p.z)
        }
        last.copy(p)
      }
    }
    geometry.setDrawRange(0, at)
    coords.needsUpdate = true
  }
}
