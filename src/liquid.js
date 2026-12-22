import { T, vec, PI, cl, mix, smooth } from './kit.js'

// The amber layer is lit by reflected softboxes. A shallow film over the
// cream paper transmits more light than the deep centre of the cup.
function glaze(map) {
  const material = new T.ShaderMaterial({
    uniforms: { stockMap: { value: map }, clock: { value: 0 } },
    vertexShader: `
      varying vec3 vNormal, vPool;
      void main(){
        vNormal = normalMatrix * normal;
        vPool = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D stockMap;
      uniform float clock;
      varying vec3 vNormal, vPool;
      void main(){
        vec2 p = vPool.xy / 105.;
        float depth = max(0., vPool.z + 49.5);
        float edge = max(0., 91. + (depth + .5)*.16514 - length(vPool.xy));
        vec3 n = normalize(vNormal);
        vec2 drift = .019*vec2(sin(clock*1.6 + 4.*p.y), cos(clock*1.4 + 2.*p.x));
        vec2 uv = .5 + .48*p + drift + .04*n.xy;
        vec3 tea = texture2D(stockMap,uv).rgb;
        vec3 col = tea * vec3(.98,1.42,1.45) + vec3(.03,.009,.001);
        col = mix(vec3(.99,.49,.089),col,1.-exp(-.082*depth));
        col *= 1.-.42*exp(-edge*.19);

        // The rolled lip and the two studio lights bend with the surface.
        vec3 ray = reflect(vec3(0.,0.,-1.), n);
        vec2 q = p + vec2(.45,.27)*ray.xy;
        float chop = sin(34.*p.x + 15.*p.y - 2.3*clock) * sin(28.*p.y + clock);
        q.y += .014*chop;
        q.x += .013*sin(56.*p.y - 3.*clock + 2.*chop);
        float glitter = smoothstep(.05,.8, .51+.45*cos(19.*p.x-8.*p.y+clock)+.17*chop);
        float streak = abs(q.y - .72 + .31*q.x*q.x - .10*q.x);
        float mask = 1.-smoothstep(.35,.86,abs(q.x+.23));
        float glint = mask*(.102*exp(-streak*14.) + glitter*.93*exp(-streak*103.));
        glint += mask*.43*glitter*exp(-abs(streak-.034)*158.);
        float strip = abs(q.x - .76 + .42*q.y*q.y);
        glint += (.105*exp(-strip*17.)+.96*glitter*exp(-strip*97.))*(1.-smoothstep(.18,.58,abs(q.y-.2)));
        glint += (.07+.84*pow(abs(dot(normalize(p+.0001),vec2(.65,.76))),5.))*exp(-abs(edge-1.7)*1.8);
        glint += .12*pow(1.-max(0.,n.z),2.) + .055*max(0.,-ray.x);
        col += vec3(1.,.93,.79)*glint;
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  // The shared texture is managed by the stall's regular material cleanup.
  material.map = map
  return material
}

// A tapered cup, sliced by a plane perpendicular to apparent gravity. Each
// row is clipped by both the liner and the floor; only the interior can ripple.
export function cupLiquid(soup) {
  const [surface, ...contents] = soup.children
  const oil = contents.map((o) => {
    const m = new T.Matrix4()
    const seeds = Array.from({ length: o.count }, (_, i) => {
      o.getMatrixAt(i, m)
      const b = new T.Object3D()
      m.decompose(b.position, b.quaternion, b.scale)
      const z = b.position.z / 100
      return {
        b,
        z,
        x: b.position.x / (100 * Math.sqrt(1 - z * z)),
        phase: i * 2.4,
      }
    })
    return { o, seeds }
  })
  const material = glaze(surface.material.map)
  surface.material.dispose()
  surface.material = material
  surface.geometry.dispose()
  const grid = (surface.geometry = new T.PlaneGeometry(2, 2, 36, 60))
  surface.frustumCulled = false
  const { position, uv } = grid.attributes,
    tmp = new T.Object3D()
  const axis = vec(1, 0, 0),
    tiltQ = new T.Quaternion()
  const floor = -49.5,
    taper = 18 / 109
  let lastTime,
    lastY,
    rocking = 0,
    speed = 0
  return (t, level, tilt, sip, pouring, cupY) => {
    // Damped slosh when lifting the cup or pulling a skewer out.
    const dt = cl(t - (lastTime ?? t), 0, 0.067)
    rocking = cl(rocking + 0.125 * (cupY - (lastY ?? cupY)), -7, 7)
    speed += dt * (-107 * rocking - 5.7 * speed)
    rocking += dt * speed
    lastTime = t
    lastY = cupY
    material.uniforms.clock.value = t
    const sip1 = Math.sin(PI * smooth((sip + 0.13) / 1.09))
    const sip2 = Math.sin(PI * smooth((sip - 1.01) / 0.55))
    const surge = 0.82 * sip1 + sip2
    const low = smooth(level / 0.12)
    const base = mix(-48, 22.4, level)
    const rim = mix(base, 54.2 + 1.75 * surge, tilt * low)
    const front = 91.28 + taper * (rim + 50)
    const slope = (tilt * (rim - floor)) / (29 + 285 * level ** 1.18)
    const radius0 = front * (1 - taper * slope)
    const back = Math.max(
      -radius0 / (1 + taper * slope),
      front - (rim - floor) / Math.max(slope, 1e-6),
    )
    const width = (z) =>
      Math.sqrt(Math.max(0, (radius0 + taper * slope * z) ** 2 - z * z))
    const height = (x, z, w) => {
      const flat = rim - slope * (front - z)
      const fade = cl((w - Math.abs(x)) * 0.11) * cl((flat - floor) * 0.27)
      const d = Math.sqrt((x - 42) ** 2 + (z - 26) ** 2)
      const pool =
        Math.sin(0.081 * x - 0.036 * z + 3.6 * t) +
        0.62 * Math.cos(0.042 * x + 0.096 * z - 4.8 * t)
      const pull = Math.sin(0.14 * (front - z) + 0.00068 * x * x - 12 * sip)
      const wake = Math.sin(0.235 * d - 17 * t) * Math.exp(-0.014 * d)
      const wave =
        (0.63 + surge * 1.56 + pouring * 0.63) * pool +
        4.9 * pouring * wake +
        2.7 * surge * pull +
        (rocking * (z + 0.23 * x)) / 94
      return Math.max(
        floor,
        flat + fade * wave + 1.3 * (1 - fade) * cl((flat - floor) * 0.2),
      )
    }
    // The wrist rocks between mouthfuls. The garnishes lag and drift
    // toward the low edge, slipping out with the broth at different times.
    soup.rotation.y =
      0.035 * Math.sin(t * 1.7) +
      0.016 * rocking +
      tilt * (0.135 * Math.sin(7 * sip) - 0.065 * surge)
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      const z = mix(front, back, 0.5 - 0.5 * Math.cos(PI * v))
      const w = width(z),
        x = w * (2 * u - 1)
      position.setXYZ(i, x, -z, height(x, z, w))
    }
    position.needsUpdate = true
    grid.computeVertexNormals()
    tiltQ.setFromAxisAngle(axis, -Math.atan(slope))
    for (const { o, seeds } of oil) {
      seeds.forEach(({ b, z, x, phase }, i) => {
        const drift = 0.036 * Math.sin(2 * t + phase) + 0.08 * surge
        const travel =
          0.5 +
          z * 0.5 +
          (1 - level) * tilt * (0.27 + 0.19 * Math.cos(phase)) +
          drift
        const along = mix(back, front, cl(travel, 0.035, 0.97))
        const w = width(along)
        const across =
          cl(
            x +
              0.057 * Math.sin(2.6 * t + phase) +
              0.084 * surge * Math.sin(phase),
            -0.96,
            0.96,
          ) * w
        tmp.position.set(across, height(across, along, w) + b.position.y, along)
        tmp.quaternion.copy(tiltQ).multiply(b.quaternion)
        tmp.scale
          .copy(b.scale)
          .multiplyScalar(
            smooth(level / 0.16) * (1 - smooth((travel - 0.96) / 0.065)),
          )
        tmp.updateMatrix()
        o.setMatrixAt(i, tmp.matrix)
      })
      o.instanceMatrix.needsUpdate = true
    }
  }
}
