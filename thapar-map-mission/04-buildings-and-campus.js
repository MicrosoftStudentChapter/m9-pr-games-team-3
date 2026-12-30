/* ---------- the last steps of each frame: contact shadows, glow, film look ---------- */
let grade, scenePass;
class ScenePass extends Pass {
  constructor() {
    super();
    this.needsSwap = false;
    this.ao = true;
    this.rt = null;
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
    this.m = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        d: { value: null },
        px: { value: new T.Vector2() },
        ip: { value: new T.Matrix4() },
        pr: { value: new T.Matrix4() },
      },
      vertexShader: vs,
      fragmentShader: `varying vec2 u;uniform sampler2D d;uniform vec2 px;uniform mat4 ip,pr;vec3 P(vec2 q){vec4 p=ip*vec4(vec3(q,texture2D(d,q).r)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 p=P(u);if(-p.z>90.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}vec3 l=P(u-vec2(px.x,0.)),r=P(u+vec2(px.x,0.)),t=P(u+vec2(0.,px.y)),b=P(u-vec2(0.,px.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p;vec3 n=normalize(cross(dx,dy));float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;float R=.9,sr=min(R*pr[1][1]*.5/-p.z,.18);for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,a=a0+float(i)*2.3999;vec2 q=u+vec2(cos(a),sin(a))*sr*k*vec2(pr[0][0]/pr[1][1],1.);vec3 v=P(q)-p;float dd=dot(v,v);o+=max(0.,dot(v,n)-.02-.0015*-p.z)/(dd+.06)*smoothstep(R*R*2.2,0.,dd);}gl_FragColor=vec4(clamp(1.-o*.17,0.,1.),-p.z,0.,1.);}`,
    });
    this.c = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { s: { value: null }, a: { value: null }, px: { value: new T.Vector2() }, on: { value: 1 } },
      vertexShader: vs,
      fragmentShader: `varying vec2 u;uniform sampler2D s,a;uniform vec2 px;uniform float on;void main(){vec4 c=texture2D(s,u);if(on>.5){vec2 z=texture2D(a,u).rg;float w=1.,o=z.r;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 q=texture2D(a,u+vec2(x,y)*px).rg;float k=max(0.,1.-abs(q.g-z.g)*2.5/(1.+z.g*.05));o+=q.r*k;w+=k;}o/=w;float lum=dot(c.rgb,vec3(.3,.6,.1));c.rgb*=mix(pow(o,1.35),1.,smoothstep(.8,2.2,lum));}gl_FragColor=vec4(min(c.rgb,vec3(40.)),1.);}`,
    });
    this.f = new FullScreenQuad(this.m);
    this.f2 = new FullScreenQuad(this.c);
  }
  setSize(w, h) {
    this.rt?.dispose();
    this.a?.dispose();
    this.rt = new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      samples: 4,
      depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
    });
    this.a = new T.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), {
      type: T.HalfFloatType,
      format: T.RGFormat,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      depthBuffer: false,
    });
  }
  render(r, wb, rb) {
    r.setRenderTarget(this.rt);
    r.render(sc, cam);
    if (this.ao) {
      this.m.uniforms.d.value = this.rt.depthTexture;
      this.m.uniforms.px.value.set(1 / this.a.width, 1 / this.a.height);
      this.m.uniforms.ip.value.copy(cam.projectionMatrixInverse);
      this.m.uniforms.pr.value.copy(cam.projectionMatrix);
      r.setRenderTarget(this.a);
      this.f.render(r);
    }
    const c = this.c.uniforms;
    c.s.value = this.rt.texture;
    c.a.value = this.a.texture;
    c.px.value.set(1 / this.a.width, 1 / this.a.height);
    c.on.value = this.ao ? 1 : 0;
    r.setRenderTarget(rb);
    this.f2.render(r);
  }
}
function makePost() {
  composer = new EffectComposer(R, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }));
  scenePass = new ScenePass();
  composer.addPass(scenePass);
  bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.22, 0.6, 1.1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, t: U.t, night: { value: 1 } },
    vertexShader:
      'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 u;uniform sampler2D tDiffuse;uniform float t,night;void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(1.32,1.15,night));c=mix(c,c*c*(3.-2.*c),.32);c+=vec3(-.006,-.002,.010)*night*(1.-l);vec2 q=u-.5;c*=1.-dot(q,q)*.42;c+=(fract(sin(dot(u+fract(t),vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}',
  });
  composer.addPass(grade);
}

const FC = 0.26,
  shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString(T.SRGBColorSpace);
/* a wall, 4 bays by 4 floors: colour, relief with gloss, and what glows at night */
const FCELL = {};
function facade(o) {
  const q = 128,
    N = 512,
    K = o.hi ? 2 : 1,
    M = N * K,
    mk = () => {
      const c = document.createElement('canvas');
      c.width = c.height = M;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.scale(K, K);
      return [c, g];
    },
    [A, a] = mk(),
    [H, h] = mk(),
    [E, e] = mk(),
    wall = real(o.wall);
  const gr = (v, g = 1) => `rgb(${(v * 255) | 0},${(g * 255) | 0},0)`,
    box = (c, x, y, w, d, z, gl = 1) => {
      a.fillStyle = c;
      a.fillRect(x, y, w, d);
      h.fillStyle = gr(z, gl);
      h.fillRect(x, y, w, d);
      e.fillStyle = '#000';
      e.fillRect(x, y, w, d);
    },
    dark = (x, y, w, d, k0, k1, v = 1) => {
      const g = v ? a.createLinearGradient(0, y, 0, y + d) : a.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, `rgba(8,8,12,${k0})`);
      g.addColorStop(1, `rgba(8,8,12,${k1})`);
      a.fillStyle = g;
      a.fillRect(x, y, w, d);
    };
  box(wall, 0, 0, N, N, 0.5);
  if (o.rib)
    for (let x = 0; x < N; x += 8) {
      box(shade(wall, 0.8), x, 0, 3, N, 0.34);
      dark(x, 0, 3, N, 0.35, 0.1, 0);
    }
  if (o.stone)
    for (let y = 0; y < N; y += 32)
      for (let x = 0; x < N; x += 64)
        box(shade(wall, 0.86 + rnd() * 0.24), x + ((y / 32) % 2) * 32 + 1, y + 1, 62, 30, 0.56);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const X0 = x * q,
        Y0 = y * q,
        lit = rnd() < (o.lit ?? 0.24),
        w = o.ww || 56,
        d = o.wh || 62,
        wx = X0 + (q - w) / 2 + (o.fin ? (o.finW || 14) / 2 : 0),
        wy = Y0 + (o.wy ?? 26),
        fr = real(o.frame || '#d8d4cc', 0.6),
        shp = (g, m = 0) => {
          g.beginPath();
          if (o.win === 'arch') {
            g.moveTo(wx - m, wy + d + m);
            g.lineTo(wx - m, wy + w / 2);
            g.arc(wx + w / 2, wy + w / 2, w / 2 + m, Math.PI, 0);
            g.lineTo(wx + w + m, wy + d + m);
          } else if (o.win === 'round') g.arc(wx + w / 2, wy + d / 2, Math.min(w, d) / 2 + m, 0, 7);
          else g.rect(wx - m, wy - m, w + 2 * m, d + 2 * m);
          g.closePath();
        };
      a.fillStyle = '#0004';
      shp(a, 7);
      a.fill();
      a.fillStyle = o.frame ? fr : shade(wall, 0.9);
      h.fillStyle = gr(0.74);
      for (const g of [a, h]) {
        shp(g, 5);
        g.fill();
      }
      h.fillStyle = gr(0.1, 0.04);
      shp(h);
      h.fill();
      a.save();
      shp(a);
      a.clip();
      const g = a.createLinearGradient(0, wy, 0, wy + d);
      if (lit) {
        const cT = ['#f4d9a2', '#f6e6c6', '#dfe6ea', '#f0cd8e'][(rnd() * 4) | 0];
        g.addColorStop(0, cT);
        g.addColorStop(1, shade(cT, 0.55));
      } else {
        g.addColorStop(0, '#1b222c');
        g.addColorStop(0.6, '#0f141b');
        g.addColorStop(1, '#1a1b1d');
      }
      a.fillStyle = g;
      a.fillRect(wx - 2, wy - 2, w + 4, d + 4);
      if (lit) {
        a.fillStyle = '#fffbe8';
        a.fillRect(wx + w * 0.3, wy + 3, w * 0.4, 2);
        a.fillStyle = '#6a4a3488';
        a.fillRect(wx + w * (0.55 + rnd() * 0.2), wy + d * 0.45, w * 0.3, d * 0.6);
        if (rnd() < 0.5) {
          a.fillStyle = '#3a2a2499';
          for (let i = 0; i < 4; i++)
            a.fillRect(wx + w * 0.08 + i * w * 0.06, wy + d * (0.3 + rnd() * 0.1), w * 0.04, d * 0.25);
        }
        if (rnd() < 0.22) {
          a.fillStyle = '#15100fdd';
          a.beginPath();
          a.ellipse(wx + w * 0.62, wy + d * 0.5, 4, 5, 0, 0, 7);
          a.fill();
          a.beginPath();
          a.ellipse(wx + w * 0.62, wy + d * 0.95, 9, 24, 0, 0, 7);
          a.fill();
        }
      }
      const cu = rnd();
      if (cu < 0.62 && w > 30) {
        const cc = ['#8a6f5a', '#6f7d86', '#9a8a72', '#7a4f48', '#c4b8a4'][(rnd() * 5) | 0],
          L = cu < 0.2 ? 1 : 0.2 + rnd() * 0.25;
        for (const s of cu < 0.4 ? [0, 1] : [0]) {
          const cw = (w * L) / (L === 1 ? 2 : 1),
            x0 = s ? wx + w - cw : wx;
          for (let i = 0; i < cw; i += 3) {
            a.fillStyle = shade(cc, (lit ? 1 : 0.34) * (0.7 + 0.35 * Math.sin(i * 1.1)));
            a.fillRect(x0 + i, wy, 3, d);
          }
        }
      }
      dark(wx, wy, w, d * 0.2, 0.6, 0);
      dark(wx, wy, w * 0.12, d, 0.4, 0, 0);
      a.restore();
      if (lit) {
        e.save();
        shp(e);
        e.clip();
        e.drawImage(A, (wx - 2) * K, (wy - 2) * K, (w + 4) * K, (d + 4) * K, wx - 2, wy - 2, w + 4, d + 4);
        e.restore();
      }
      if (o.win !== 'round') {
        const mu = real(o.mull || '#e6e4de', 0.6);
        for (let i = 1; i < (o.pan || 2); i++) box(mu, wx + (w * i) / (o.pan || 2) - 1.5, wy, 3, d, 0.3);
        if (d > 54) box(mu, wx, wy + d * 0.3, w, 2, 0.3);
        if (o.grill) {
          a.fillStyle = '#2a2c30';
          for (let i = 1; i < 9; i++) a.fillRect(wx + (w * i) / 9 - 0.4, wy, 0.9, d);
        }
      }
      box(shade(wall, 1.06), wx - 7, wy + d + 4, w + 14, 4, 0.9);
      dark(wx - 7, wy + d + 8, w + 14, 8, 0.35, 0);
      if (o.balc) {
        dark(X0, Y0 + 84, q, 10, 0, 0.25);
      }
      if (o.shade)
        (box(real(o.shade), wx - 12, wy - 15, w + 24, 7, 1), dark(wx - 12, wy - 8, w + 24, 12, 0.45, 0));
      if (o.fin) {
        box(real(o.fin), X0, Y0, o.finW || 14, q, 0.95);
        dark(X0 + (o.finW || 14), Y0, 8, q, 0.4, 0, 0);
      }
      if (rnd() < 0.3) {
        a.fillStyle = '#5a5e62';
        a.fillRect(X0 + q - 8, Y0, 2.4, q);
        a.fillStyle = '#0003';
        a.fillRect(X0 + q - 5.6, Y0, 2, q);
        h.fillStyle = gr(0.8);
        h.fillRect(X0 + q - 8, Y0, 2.4, q);
      }
    }
    if (o.band) {
      box(real(o.band), 0, y * q + q - (o.bandH || 14), N, o.bandH || 14, 0.86);
      dark(0, y * q, N, 9, 0.35, 0);
    } else {
      a.fillStyle = '#0002';
      a.fillRect(0, y * q + q - 1.5, N, 1.5);
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = rnd() * N,
      y = rnd() * N,
      d = 30 + rnd() * 150,
      w = 2 + rnd() * 14,
      g = a.createLinearGradient(0, y, 0, y + d);
    g.addColorStop(0, '#0000');
    g.addColorStop(0.08, `rgba(24,20,18,${0.05 + rnd() * 0.14})`);
    g.addColorStop(1, '#0000');
    a.fillStyle = g;
    a.fillRect(x, y, w, d);
  }
  // relief to normals; the third channel is gloss
  const I = h.getImageData(0, 0, M, M),
    D = I.data,
    Z = new Float32Array(M * M),
    G = new Uint8Array(M * M);
  for (let i = 0; i < M * M; i++) {
    Z[i] = D[i * 4] / 255;
    G[i] = D[i * 4 + 1];
  }
  const B = new Float32Array(M * M);
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++) {
      const x1 = (x + 1) % M,
        y1 = ((y + 1) % M) * M,
        yy = y * M;
      B[yy + x] = (Z[yy + x] * 2 + Z[yy + x1] + Z[y1 + x]) / 4;
    }
  const s = o.hi ? 2.6 : 3.4;
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++) {
      const dx = (B[y * M + ((x + 1) % M)] - B[y * M + ((x + M - 1) % M)]) * s,
        dy = (B[((y + 1) % M) * M + x] - B[((y + M - 1) % M) * M + x]) * s,
        l = Math.hypot(dx, dy, 1),
        i = (y * M + x) * 4;
      D[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      D[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      D[i + 2] = G[y * M + x];
      D[i + 3] = 255;
    }
  h.setTransform(1, 0, 0, 1, 0, 0);
  h.putImageData(I, 0, 0);
  let E2 = E;
  if (M > 512) {
    E2 = document.createElement('canvas');
    E2.width = E2.height = 512;
    E2.getContext('2d').drawImage(E, 0, 0, 512, 512);
  }
  const t = [A, E2, H].map((c, i) => {
    const t = new T.CanvasTexture(c);
    t.colorSpace = i < 2 ? T.SRGBColorSpace : T.NoColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  });
  const m = new T.MeshStandardMaterial({
    map: t[0],
    emissive: '#fff',
    emissiveMap: t[1],
    normalMap: t[2],
    vertexColors: true,
    roughness: 0.92,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.dt = { value: tex(o.brick ? 'brick' : 'plas', o.brick) };
    s.uniforms.dn = { value: tex(o.brick ? 'brickn' : 'plasn') };
    s.uniforms.wc = { value: new T.Color(wall) };
    s.fragmentShader =
      'uniform sampler2D dt,dn;uniform vec3 wc;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
 vec4 nr=texture2D(normalMap,vNormalMapUv);float gls=1.-nr.b;vec2 du=vMapUv*vec2(14.8,15.6)*${o.brick ? '.52' : '.33'};vec3 dc=texture2D(dt,du).rgb;${o.brick ? 'float iw=(1.-gls)*smoothstep(.12,.03,distance(diffuseColor.rgb,wc))*smoothstep(.62,.5,length(nr.rg-.5)*4.);float bl=dot(dc,vec3(.35,.5,.15));diffuseColor.rgb=mix(diffuseColor.rgb,mix(dc*vec3(.62,.5,.45),diffuseColor.rgb*(bl*3.2+.25),.45),clamp(iw*1.4,0.,1.));' : 'diffuseColor.rgb*=mix(dc.r*.75+texture2D(dt,du*.17+.4).r*.5,1.,gls);'}`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.07,gls);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gls*.35;')
        .replace(
          '#include <normal_fragment_maps>',
          `vec3 mp=vec3(nr.rg*2.-1.,0.);mp.xy+=(texture2D(dn,du).rg*2.-1.)*${o.brick ? '.7' : '.3'}*(1.-gls);mp.xy*=vec2(1.15);mp.z=sqrt(max(.05,1.-dot(mp.xy,mp.xy)));normal=normalize(tbn*mp);`,
        );
  };
  m.customProgramCacheKey = () => 'fac' + (o.brick ? 1 : 0);
  FACM.push(m);
  return m;
}
const ST = {
  tower: {
    f: {
      hi: 1,
      wall: '#a9abac',
      win: 'sq',
      ww: 60,
      wh: 74,
      wy: 20,
      mull: '#d8d8d4',
      balc: '#2a2c30',
      lit: 0.3,
    },
    rf: '#c9c8c2',
    x: 'louvre',
    c: '#a3262a',
  },
  mainb: {
    f: {
      hi: 1,
      wall: '#ead9a4',
      win: 'sq',
      ww: 104,
      wh: 60,
      wy: 34,
      pan: 4,
      glass: '#1c222a',
      mull: '#7c2c22',
      frame: '#8c3426',
    },
    rf: '#c9bd98',
    x: 'plain',
    c: '#a8402c',
  }, // wall and window recipe, roof colour, roof type, and extras
  tejas: {
    f: {
      hi: 1,
      ac: 1,
      wall: '#f1f0ec',
      win: 'sq',
      ww: 44,
      wh: 64,
      frame: '#f6f5f1',
      mull: '#5a1f1c',
      fin: '#85888e',
      finW: 22,
      balc: '#d8d8d4',
      lit: 0.3,
    },
    rf: '#a6a8ac',
    x: 'tejas',
    c: '#efeeea',
  },
  vyan: {
    f: {
      hi: 1,
      wall: '#f0ead8',
      win: 'sq',
      ww: 94,
      wh: 46,
      wy: 40,
      pan: 3,
      glass: '#1c2f4a',
      mull: '#e8e6de',
      band: '#c3c8cc',
      bandH: 16,
    },
    rf: '#b9b2a4',
    x: 'vyan',
    c: '#f0ead8',
  },
  anantam: {
    f: { hi: 1, wall: '#c23a28', rib: 1, win: 'sq', ww: 26, wh: 70, pan: 1, lit: 0.4, glass: '#3a1a20' },
    rf: '#8e2c1f',
    x: 'facet',
    c: '#a8351f',
  },
  ananta: {
    f: { hi: 1, wall: '#f0efea', win: 'sq', ww: 70, wh: 70, wy: 22, pan: 2, glass: '#2c3e4c', lit: 0.3 },
    rf: '#a5a39e',
    x: 'plain',
    c: '#f4f3ee',
  },
  lab: {
    f: { hi: 1, wall: '#d2553a', stone: 1, win: 'sq', ww: 22, wh: 88, pan: 1, lit: 0.35, glass: '#4a1f22' },
    rf: '#a8402a',
    x: 'lab',
    c: '#d2553a',
  },
  amritam: {
    f: { hi: 1, wall: '#efece4', win: 'sq', ww: 52, wh: 62, frame: '#a83a34', mull: '#ffffff', lit: 0.3 },
    rf: '#d6d2c6',
    x: 'shutter',
    c: '#a83a34',
  },
  prithvi: {
    f: { wall: '#e4dcc8', win: 'sq', ww: 56, wh: 58, shade: '#cfc6b0', band: '#a9543c', bandH: 8 },
    rf: '#d8d2c2',
    x: 'plain',
    c: '#d8d2c2',
  },
  neeram: {
    f: { wall: '#e8e4da', win: 'sq', balc: '#2f7a8a', band: '#2f7a8a', bandH: 10 },
    rf: '#c9c8c2',
    x: 'slabs',
    c: '#2f7a8a',
  },
  nhostel: {
    f: { wall: '#d8a24a', brick: 1, win: 'sq', ww: 60, wh: 60, frame: '#fff4dc' },
    rf: '#8a5a20',
    x: 'stairs',
    c: '#fff4dc',
  },
  vahni: {
    f: { wall: '#e07a4a', win: 'round', ww: 64, wh: 64, frame: 0, band: '#fff0e0', bandH: 8 },
    rf: '#fff0e0',
    x: 'crown',
    c: '#fff0e0',
  },
  h1: {
    f: { wall: '#6a9a8a', win: 'sq', balc: '#eaf4ee', fin: '#4a7a6a' },
    rf: '#eaf4ee',
    x: 'tanks',
    c: '#eaf4ee',
  },
  h2: {
    f: { wall: '#a87ab0', win: 'arch', ww: 44, frame: '#f6eaf8' },
    rf: '#6a4672',
    x: 'arcade',
    c: '#f6eaf8',
  },
  h3: {
    f: { wall: '#c9d2da', win: 'sq', ww: 84, wh: 40, band: '#4a5a78', bandH: 20 },
    rf: '#4a5a78',
    x: 'stairs',
    c: '#4a5a78',
  },
  vasudha: {
    f: { hi: 1, wall: '#e6e6e2', win: 'arch', ww: 44, wh: 64, frame: '#f4f4f0', lit: 0.3 },
    rf: '#b4b2ac',
    x: 'plain',
    c: '#f2f2ee',
  },
  ira: {
    f: {
      hi: 1,
      ac: 1,
      wall: '#e6bd72',
      win: 'sq',
      ww: 82,
      wh: 44,
      wy: 34,
      pan: 3,
      glass: '#1c222a',
      mull: '#5a3a2c',
      lit: 0.3,
    },
    rf: '#f6f4ee',
    x: 'plain',
    c: '#9c3a30',
  },
  tan: {
    f: {
      wall: '#2f6a9a',
      win: 'sq',
      ww: 112,
      wh: 100,
      wy: 12,
      pan: 4,
      lit: 0.42,
      glass: '#3f8ac0',
      mull: '#dfeaf4',
    },
    rf: '#dfe6ee',
    x: 'glass',
    c: '#dfe6ee',
  },
  gblock: {
    f: { wall: '#9a4a34', brick: 1, win: 'sq', ww: 64, wh: 56, frame: '#e8dcc8', shade: '#e8dcc8' },
    rf: '#a3a19b',
    x: 'portico',
    c: '#e8dcc8',
  },
  acad: {
    f: {
      wall: '#b4553c',
      brick: 1,
      win: 'sq',
      ww: 96,
      wh: 58,
      pan: 4,
      shade: '#e0d8c6',
      band: '#e0d8c6',
      bandH: 10,
    },
    rf: '#aaa69c',
    x: 'plain',
    c: '#e0d8c6',
  },
  acad2: {
    f: { wall: '#cfc8b6', win: 'sq', ww: 40, wh: 80, frame: '#6a8a7a', band: '#6a8a7a' },
    rf: '#c9bfaa',
    x: 'crown',
    c: '#c9bfaa',
  },
  dir: {
    f: { wall: '#f4f0e4', win: 'sq', ww: 40, wh: 78, frame: '#c8a860' },
    rf: '#c8a860',
    x: 'portico',
    c: '#f4f0e4',
  },
  aud: {
    f: {
      hi: 1,
      wall: '#e4d6b2',
      win: 'sq',
      ww: 20,
      wh: 90,
      pan: 1,
      lit: 0.25,
      frame: '#8c3426',
      band: '#a8402c',
      bandH: 8,
    },
    rf: '#e4e2dc',
    x: 'plain',
    c: '#a8402c',
  },
  bank: { f: { wall: '#3f6ad0', win: 'sq', ww: 80, wh: 70 }, rf: '#ffffff', x: 'crown', c: '#ffffff' },
  cos: {
    f: { hi: 1, wall: '#e8dcc0', win: 'sq', ww: 98, wh: 44, wy: 18, pan: 4, lit: 0.5, frame: '#d8caa8' },
    rf: '#c8b898',
    x: 'cos',
    c: '#a84a30',
  },
  vyom: {
    f: {
      hi: 1,
      ac: 1,
      wall: '#4a6fb0',
      win: 'sq',
      ww: 44,
      wh: 70,
      fin: '#f2c84a',
      finW: 12,
      frame: '#f0f4fa',
    },
    rf: '#f2c84a',
    x: 'slabs',
    c: '#f0f4fa',
  },
  eblock: {
    f: { wall: '#ddd5c4', win: 'arch', ww: 56, wh: 78, frame: '#fff0d8' },
    rf: '#eeebe2',
    x: 'arcade',
    c: '#eeebe2',
  },
  fblock: {
    f: { wall: '#ddd5c4', win: 'sq', ww: 100, wh: 44, band: '#e6ebf2', bandH: 12 },
    rf: '#eeebe2',
    x: 'fins',
    c: '#eeebe2',
  },
  hblock: {
    f: { wall: '#a8503a', brick: 1, win: 'sq', ww: 36, wh: 84, shade: '#f0e4d0' },
    rf: '#e4e1d8',
    x: 'stairs',
    c: '#f0e4d0',
  },
  guest: {
    f: { wall: '#f0e6d0', win: 'arch', ww: 46, balc: '#7a5a3a' },
    rf: '#a8593a',
    x: 'portico',
    c: '#f8f0e0',
  },
  guest2: { f: { wall: '#dcc8a0', win: 'arch', ww: 46 }, rf: '#a8593a', x: 'crown', c: '#a8593a' },
  pump: { f: { wall: '#9aa6a8', win: 'sq', ww: 40, wh: 40 }, rf: '#6a7678', x: 'tanks', c: '#c8d0d0' },
  gate: {
    f: { wall: '#b0402e', brick: 1, win: 'round', ww: 30, wh: 30 },
    rf: '#f0e2cc',
    x: 'gate',
    c: '#f0e2cc',
  },
  stage: {
    f: { wall: '#a86a4a', stone: 1, win: 'sq', ww: 10, wh: 10 },
    rf: '#6a4030',
    x: 'crown',
    c: '#e8c8a0',
  },
  elc: {
    f: { wall: '#e6e2d6', win: 'sq', ww: 108, wh: 80, wy: 20, pan: 3, lit: 0.5, glass: '#2a6a7a' },
    rf: '#d8d4ca',
    x: 'glass',
    c: '#d8d4ca',
  },
  venture: {
    f: { wall: '#dedad0', win: 'sq', ww: 16, wh: 100, pan: 1, lit: 0.6 },
    rf: '#f4f2ec',
    x: 'crown',
    c: '#f4f2ec',
  },
  ambaram: {
    f: {
      wall: '#b4573f',
      win: 'sq',
      ww: 40,
      wh: 52,
      frame: '#f0eee8',
      mull: '#f0eee8',
      fin: '#dfe1e0',
      finW: 18,
    },
    rf: '#f0ece2',
    x: 'plain',
    c: '#dfe1e0',
  },
  viyat: {
    f: { ac: 1, wall: '#ddd6c6', win: 'arch', ww: 48, frame: '#ffeef4' },
    rf: '#efece4',
    x: 'arcade',
    c: '#efece4',
  },
  poly: {
    f: { wall: '#c8b078', win: 'sq', ww: 92, wh: 50, pan: 3, shade: '#7a6030' },
    rf: '#a8a49a',
    x: 'grid',
    c: '#c8c2b4',
  },
  shop: {
    f: { wall: '#d8804a', win: 'sq', ww: 90, wh: 70, lit: 0.7 },
    rf: '#5a3a2a',
    x: 'awning',
    c: '#e8402f',
  },
  shed: {
    f: { wall: '#c9b79a', win: 'sq', ww: 96, wh: 34, wy: 18, pan: 5, lit: 0.4 },
    rf: '#c8502f',
    x: 'saw',
    c: '#d86a40',
  },
  gur: {
    f: { wall: '#fdf8ec', win: 'arch', ww: 58, wh: 80, wy: 22, lit: 1, frame: '#e8c25a' },
    rf: '#fdf8ec',
    x: 'gur',
    c: '#fdf8ec',
  },
  lab2: {
    f: { wall: '#2a2e3c', win: 'sq', ww: 16, wh: 100, pan: 1, lit: 0.6 },
    rf: '#ff8a3a',
    x: 'crown',
    c: '#ff8a3a',
  },
  tslas: {
    f: {
      wall: '#b0553c',
      win: 'sq',
      ww: 112,
      wh: 46,
      pan: 5,
      glass: '#5f7886',
      band: '#c0462f',
      bandH: 14,
      lit: 0.4,
    },
    rf: '#c8604a',
    x: 'plain',
    c: '#c0462f',
  },
  cafe: {
    f: { wall: '#5a8a4a', win: 'sq', ww: 96, wh: 72, lit: 0.8 },
    rf: '#f0ede6',
    x: 'awning',
    c: '#f2c230',
  },
  health: {
    f: { wall: '#f6fbfb', win: 'sq', ww: 50, frame: '#4ab08a' },
    rf: '#d6d2c8',
    x: 'crown',
    c: '#d6d2c8',
  },
  fac: {
    f: { wall: '#e6dfd0', win: 'sq', ww: 54, balc: '#c8c0b0', lit: 0.35 },
    rf: '#d8d4c8',
    x: 'tanks',
    c: '#f0efea',
  },
  home1: { f: { wall: '#e8dcc0', win: 'sq', ww: 44, lit: 0.5 }, rf: '#b7b3a8', x: 'plain', c: '#b7b3a8' },
  home2: { f: { wall: '#d9d4c6', win: 'sq', ww: 44, lit: 0.5 }, rf: '#c2bcb0', x: 'plain', c: '#c2bcb0' },
  home3: { f: { wall: '#e0cdb8', win: 'sq', ww: 44, lit: 0.5 }, rf: '#a9a69e', x: 'plain', c: '#a9a69e' },
};
const styleOf = (b, i) => (b.s === 'home' ? 'home' + ((b.i % 3) + 1) : b.s);
/* an outline moved outwards by d */
const off = (p, d) =>
  p.map((q, i) => {
    const n = p.length,
      a = p[(i + n - 1) % n],
      b = p[(i + 1) % n],
      u = (x, y) => {
        const l = Math.hypot(y[0] - x[0], y[1] - x[1]) || 1;
        return [(y[1] - x[1]) / l, -(y[0] - x[0]) / l];
      },
      A = u(a, q),
      B = u(q, b),
      k = Math.max(0.45, 1 + A[0] * B[0] + A[1] * B[1]);
    return [q[0] + ((A[0] + B[0]) / k) * d, q[1] + ((A[1] + B[1]) / k) * d];
  });
const mesh3 = (v, uv) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i < N.count; i++)
    if (!(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) > 0.5)) N.setXYZ(i, 0, 1, 0);
  return g;
};
const quad = (v, a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
/* a flat slab around an outline: from the outline to d metres outside it */
function ring(p, y, h, d, c, em) {
  const o = off(p, d),
    v = [],
    n = p.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      A = p[i],
      B = p[j],
      a = o[i],
      b = o[j];
    quad(v, [b[0], y, b[1]], [a[0], y, a[1]], [a[0], y + h, a[1]], [b[0], y + h, b[1]]);
    quad(v, [A[0], y + h, A[1]], [B[0], y + h, B[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]]);
    quad(v, [B[0], y, B[1]], [A[0], y, A[1]], [a[0], y, a[1]], [b[0], y, b[1]]);
  }
  put(mesh3(v), c, em);
}
/* railing along an outline */
const RAIL = [],
  v0 = [];
function rail(p, y, h, d, c) {
  if (h) {
    const o = off(p, d),
      v = [],
      uv = [];
    let u = 0;
    for (let i = 0; i < o.length; i++) {
      const a = o[i],
        b = o[(i + 1) % o.length],
        L = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const P = [
        [b[0], y, b[1], u + L, 0],
        [a[0], y, a[1], u, 0],
        [a[0], y + h, a[1], u, 1],
        [b[0], y + h, b[1], u + L, 1],
      ];
      for (const j of [0, 1, 2, 0, 2, 3]) {
        v.push(P[j][0], P[j][1], P[j][2]);
        uv.push(P[j][3], P[j][4]);
      }
      u += L;
      for (const t of [y + h]) {
        const w = 0.03;
        quad(v0, [b[0], t - w, b[1]], [a[0], t - w, a[1]], [a[0], t + w, a[1]], [b[0], t + w, b[1]]);
      }
    }
    const g = mesh3(v, uv),
      n = v.length / 3,
      k = new Float32Array(n * 3);
    C0.set(real(c));
    for (let i = 0; i < n; i++) k.set([C0.r, C0.g, C0.b], i * 3);
    g.setAttribute('color', new T.BufferAttribute(k, 3));
    RAIL.push(g);
    if (v0.length) {
      put(mesh3(v0.splice(0)), c);
    }
  }
  return;
  const o = off(p, d),
    v = [];
  for (let i = 0; i < o.length; i++) {
    const a = o[i],
      b = o[(i + 1) % o.length];
    for (const [k, t] of [
      [h, 0.09],
      [h * 0.5, 0.05],
    ])
      quad(v, [b[0], y + k - t, b[1]], [a[0], y + k - t, a[1]], [a[0], y + k, a[1]], [b[0], y + k, b[1]]);
  }
  put(mesh3(v), c);
}
const edges = (p) =>
  p.map((a, i) => {
    const b = p[(i + 1) % p.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return {
      a,
      b,
      L,
      d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      n: [(b[1] - a[1]) / L, -(b[0] - a[0]) / L],
      ry: Math.atan2(b[1] - a[1], -(b[0] - a[0])) + Math.PI / 2,
    };
  });
const at = (e, t, o = 0) => [e.a[0] + e.d[0] * t + e.n[0] * o, e.a[1] + e.d[1] * t + e.n[1] * o],
  face = (e) => Math.atan2(e.n[0], e.n[1]); // rotation that turns +z to the outside
const eb = (e, t, o, y, w, h, d, c, em) => {
  const q = at(e, t, o);
  bxAt(q[0], y, q[1], w, h, d, c, face(e), em);
};
const edist = (p, x, z) =>
  Math.min(
    ...edges(p).map((e) => {
      const t = clamp((x - e.a[0]) * e.d[0] + (z - e.a[1]) * e.d[1], 0, e.L),
        q = at(e, t);
      return Math.hypot(q[0] - x, q[1] - z);
    }),
  );
/* points on a roof, away from its edges */
const roofPts = (b, n, m) => {
  const o = [];
  for (let i = 0; i < 300 && o.length < n; i++) {
    const x = b.x + (rnd() - 0.5) * b.r * 2,
      z = b.z + (rnd() - 0.5) * b.r * 2;
    if (
      inside(b.p, x, z) &&
      !b.hs.some((h) => inside(h, x, z)) &&
      edist(b.p, x, z) > m &&
      !o.some((q) => Math.hypot(q[0] - x, q[1] - z) < m * 2.2)
    )
      o.push([x, z]);
  }
  return o;
};
/* box that fits an outline, turned to its longest side */
const obb = (p) => {
  const E = edges(p).sort((a, b) => b.L - a.L)[0],
    c = E.d[0],
    s = E.d[1];
  let a = 1e9,
    b = -1e9,
    u = 1e9,
    v = -1e9;
  for (const q of p) {
    const x = q[0] * c + q[1] * s,
      y = -q[0] * s + q[1] * c;
    a = Math.min(a, x);
    b = Math.max(b, x);
    u = Math.min(u, y);
    v = Math.max(v, y);
  }
  const mx = (a + b) / 2,
    my = (u + v) / 2;
  return { x: mx * c - my * s, z: mx * s + my * c, w: b - a, d: v - u, ry: -Math.atan2(s, c) };
};
/* the skywalk: a red stone deck on concrete columns with a ramp at each end, wide steps in the middle and three stone towers on it */
const DKH = 5.6,
  DK = PB.find((b) => b.s === 'lab').p,
  HOLE = W3([
    [1050, 378],
    [1084, 373.5],
    [1085, 380.5],
    [1051, 385],
  ]),
  DPOST = [],
  TOW = [
    {
      n: 'LECTURE THEATRES',
      p: [
        [1034, 352],
        [1090, 346],
        [1093, 362],
        [1080, 369.5],
        [1036, 363],
      ],
      t: [30, 37, 33, 24, 27],
    },
    {
      n: 'COMPUTER SCIENCE',
      p: [
        [1015.5, 393],
        [1058, 388.5],
        [1062, 400],
        [1034, 420],
        [1017, 417],
      ],
      t: [23, 29, 26, 19, 20],
    },
    {
      n: 'NAVA NALANDA LIBRARY',
      p: [
        [1061, 438.5],
        [1068, 428],
        [1099, 409],
        [1110, 414],
        [1115, 431.5],
      ],
      t: [20, 27, 38, 39, 31],
    },
  ].map((o) => {
    const p = o.p.map(([x, y]) => [X(x), Z(y)]),
      t = [...o.t];
    if (area(p) < 0) {
      p.reverse();
      t.reverse();
    }
    const x = p.reduce((a, q) => a + q[0], 0) / p.length,
      z = p.reduce((a, q) => a + q[1], 0) / p.length;
    return { n: o.n, p, t, x, z, r: Math.max(...p.map((q) => Math.hypot(q[0] - x, q[1] - z))) };
  });
const deckY = (x, z) => {
    const o = x / 1.28 + 800;
    return DKH * Math.min(clamp((o - 928) / 57, 0, 1), clamp((1198.5 - o) / 58, 0, 1));
  },
  stairY = (x, z) => {
    const o = x / 1.28 + 800;
    return DKH * clamp((o - 1051) / 33, 0, 1);
  };
/* floor heights you can stand on at a point */
const floors = (x, z) => {
  if (!inside(DK, x, z)) return [0];
  if (inside(HOLE, x, z)) return [stairY(x, z)];
  const h = deckY(x, z);
  return h < 2.4 ? [h] : [0, h];
};
const deckGo = (o, g) => {
  const y = g.y || 0;
  if (y < 0.01 && !inside(DK, o.x, o.z) && !inside(DK, g.x, g.z)) {
    g.y = 0;
    return;
  }
  const ok = (x, z) => {
    if (
      y > 0.6 &&
      inside(DK, x, z) &&
      !inside(HOLE, x, z) &&
      edist(DK, x, z) < Math.min(0.75, edist(DK, g.x, g.z))
    )
      return null;
    let b = null;
    for (const f of floors(x, z))
      if (Math.abs(f - y) < 0.5 && (b === null || Math.abs(f - y) < Math.abs(b - y))) b = f;
    return b;
  };
  if (y < 2)
    for (const c of DPOST) {
      const d = Math.hypot(o.x - c.x, o.z - c.z);
      if (d < 0.95 && d > 0.001) {
        o.x = c.x + ((o.x - c.x) / d) * 0.95;
        o.z = c.z + ((o.z - c.z) / d) * 0.95;
      }
    }
  let b = ok(o.x, o.z);
  if (b === null) {
    if ((b = ok(o.x, g.z)) !== null) o.z = g.z;
    else if ((b = ok(g.x, o.z)) !== null) o.x = g.x;
    else {
      o.x = g.x;
      o.z = g.z;
      b = y;
    }
  }
  g.y = b;
};
function skyDeck(add, wallsOf, roof) {
  const stoneT = cvs(1024, 1024, (g, W) => {
      g.fillStyle = '#99594a';
      g.fillRect(0, 0, W, W);
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 5; c++) {
          const k = rnd();
          g.fillStyle = `rgba(${k < 0.5 ? '60,18,8' : '255,190,150'},${0.03 + rnd() * 0.09})`;
          const x = ((c + (r % 2) * 0.5) * W) / 4.5;
          g.fillRect(x - (W / 4.5) * 0.5, (r * W) / 8, W / 4.5, W / 8);
        }
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = rnd() < 0.5 ? 'rgba(50,14,6,.07)' : 'rgba(255,205,170,.07)';
        g.fillRect(rnd() * W, rnd() * W, 1 + rnd() * 5, 1 + rnd() * 2);
      }
      g.fillStyle = 'rgba(58,22,12,.5)';
      for (let r = 0; r < 8; r++) g.fillRect(0, (r * W) / 8, W, 2);
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 5; c++) g.fillRect(((c + (r % 2) * 0.5) * W) / 4.5, (r * W) / 8, 2, W / 8);
    }),
    louT = cvs(1024, 1024, (g, W) => {
      g.fillStyle = '#8e4f41';
      g.fillRect(0, 0, W, W);
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 6; c++) {
          const x = (c * W) / 6,
            y = (r * W) / 8,
            w = W / 6,
            h = W / 8;
          g.fillStyle = `rgba(${rnd() < 0.5 ? '50,14,6' : '255,190,150'},${rnd() * 0.1})`;
          g.fillRect(x, y, w, h);
          if (rnd() < 0.14) continue;
          for (let i = 0; i < 4; i++) {
            g.fillStyle = '#2a1310';
            g.fillRect(x + 7, y + 10 + (i * h) / 4.2, w - 14, h / 9);
            g.fillStyle = 'rgba(240,150,115,.55)';
            g.fillRect(x + 7, y + 10 + (i * h) / 4.2 + h / 9, w - 14, 3);
          }
          g.fillStyle = 'rgba(60,20,12,.6)';
          g.fillRect(x, y, 3, h);
          g.fillRect(x, y, w, 2);
        }
    });
  for (const t of [stoneT, louT]) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
  }
  const st = { v: [], u: [] },
    lo = { v: [], u: [] },
    so = { v: [], u: [] },
    Qd = (m, a, b, c, d, U) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        m.v.push(...[a, b, c, d][i]);
        m.u.push(...U[i]);
      }
    };
  // deck: cut into strips so that ramps, steps and towers fit exactly
  const polys = [DK, HOLE, ...TOW.map((t) => t.p)],
    xs = new Set([X(985), X(928), X(1140.5), X(1198.5)]);
  for (const p of polys) for (const q of p) xs.add(q[0]);
  const lx = Math.min(...DK.map((q) => q[0])),
    hx = Math.max(...DK.map((q) => q[0]));
  for (let x = lx; x < hx; x += 9) xs.add(x);
  const S = [...xs].filter((x) => x >= lx && x <= hx).sort((a, b) => a - b);
  for (let i = 0; i < S.length - 1; i++) {
    const a = S[i],
      b = S[i + 1],
      m = (a + b) / 2,
      L = [];
    if (b - a < 0.001) continue;
    for (const p of polys)
      for (let j = 0; j < p.length; j++) {
        const q = p[j],
          w = p[(j + 1) % p.length];
        if ((q[0] - m) * (w[0] - m) >= 0) continue;
        const f = (x) => q[1] + ((w[1] - q[1]) * (x - q[0])) / (w[0] - q[0]);
        L.push([f(a), f(b), f(m)]);
      }
    L.sort((p, q) => p[2] - q[2]);
    const ya = deckY(a) + 0.04,
      yb = deckY(b) + 0.04;
    for (let j = 0; j + 1 < L.length; j += 2) {
      const p = L[j],
        q = L[j + 1],
        U = (x, z) => [x / 7, z / 7];
      Qd(
        st,
        [a, ya, p[0]],
        [a, ya, q[0]],
        [b, yb, q[1]],
        [b, yb, p[1]],
        [U(a, p[0]), U(a, q[0]), U(b, q[1]), U(b, p[1])],
      );
      if (Math.min(ya, yb) > 1.6)
        Qd(
          so,
          [a, ya - 0.8, p[0]],
          [b, yb - 0.8, p[1]],
          [b, yb - 0.8, q[1]],
          [a, ya - 0.8, q[0]],
          [U(a, p[0]), U(b, p[1]), U(b, q[1]), U(a, q[0])],
        );
    }
  }
  // parapets and edges
  const lights = [],
    wall = (p, inner, skip) => {
      for (const e of edges(p)) {
        if (skip(e) === 'none') continue;
        const n = Math.ceil(e.L / 3);
        for (let i = 0; i < n; i++) {
          const t0 = (e.L * i) / n,
            t1 = (e.L * (i + 1)) / n,
            A = at(e, t0),
            B = at(e, t1),
            s = inner ? 0.34 : -0.34,
            C = at(e, t0, s),
            D = at(e, t1, s),
            ha = deckY(A[0]),
            hb = deckY(B[0]);
          if (Math.max(ha, hb) < 0.3) continue;
          const P = 1.08,
            lowA = skip(e) === 'wall' || ha < 2.5 ? -0.1 : ha - 0.95,
            lowB = skip(e) === 'wall' || hb < 2.5 ? -0.1 : hb - 0.95,
            U = (t, y) => [t / 7, y / 7],
            w = (M, N, ya, yb, ta, tb) => {
              const q = [
                  [M[0], ya, M[1]],
                  [N[0], yb, N[1]],
                  [N[0], tb, N[1]],
                  [M[0], ta, M[1]],
                ],
                u = [U(t0, ya), U(t1, yb), U(t1, tb), U(t0, ta)];
              Qd(st, ...q, u);
              Qd(st, q[1], q[0], q[3], q[2], [u[1], u[0], u[3], u[2]]);
            };
          w(A, B, lowA, lowB, ha + P, hb + P);
          w(C, D, inner ? lowA : ha, inner ? lowB : hb, ha + P, hb + P);
          const c = [
              [A[0], ha + P, A[1]],
              [B[0], hb + P, B[1]],
              [D[0], hb + P, D[1]],
              [C[0], ha + P, C[1]],
            ],
            u = [
              [t0 / 7, 0],
              [t1 / 7, 0],
              [t1 / 7, 0.05],
              [t0 / 7, 0.05],
            ];
          Qd(st, ...c, u);
          Qd(st, ...[...c].reverse(), u);
          if (i % 3 === 1 && ha > 0.8) {
            const q = at(e, (t0 + t1) / 2, inner ? -0.03 : -0.38);
            bxAt(q[0], (ha + hb) / 2 + 0.32, q[1], 0.9, 0.07, 0.05, '#ffd9a0', face(e), 1);
            lights.push([at(e, (t0 + t1) / 2, inner ? -1 : -1.2), (ha + hb) / 2]);
          }
        }
      }
    };
  wall(DK, false, () => '');
  const ex = Math.max(...HOLE.map((q) => q[0])),
    wx = Math.min(...HOLE.map((q) => q[0]));
  wall(HOLE, true, (e) => {
    const m = (e.a[0] + e.b[0]) / 2;
    return Math.abs(m - ex) < 2 ? 'none' : Math.abs(m - wx) < 2 ? '' : 'wall';
  });
  lights.forEach(([q, y], i) => {
    if (i % 4 === 0) SRC.push({ x: q[0], y: y + 1.1, z: q[1], c: '#ffd0a0', i: 15 });
  });
  // the steps
  {
    const a = W2([1050.5, 381.5]),
      b = W2([1084.5, 377]),
      L = Math.hypot(b.x - a.x, b.z - a.z),
      dx = (b.x - a.x) / L,
      dz = (b.z - a.z) / L,
      n = 16,
      ry = -Math.atan2(dz, dx);
    for (let i = 0; i < n; i++) {
      const d = ((i + 0.5) * L) / n + 0.4,
        h = (DKH * (i + 1)) / n;
      bxAt(a.x + dx * d, h / 2, a.z + dz * d, L / n + 0.02, h, 8.7, i % 2 ? '#a05c4c' : '#965444', ry);
      bxAt(
        a.x + dx * (d - L / n / 2 + 0.12),
        h + 0.012,
        a.z + dz * (d - L / n / 2 + 0.12),
        0.1,
        0.02,
        8.6,
        '#d8a088',
        ry,
      );
    }
  }
  // concrete columns and ceiling lights below the deck
  for (let x = lx + 4; x < hx; x += 9.2)
    for (let z = Math.min(...DK.map((q) => q[1])) + 4; z < Math.max(...DK.map((q) => q[1])); z += 9.2) {
      const h = deckY(x);
      if (
        h < 3.4 ||
        !inside(DK, x, z) ||
        edist(DK, x, z) < 1.4 ||
        inside(HOLE, x, z) ||
        edist(HOLE, x, z) < 1.5 ||
        TOW.some((t) => inside(t.p, x, z) || edist(t.p, x, z) < 1.6)
      )
        continue;
      cyAt(x, (h - 0.8) / 2, z, 0.38, 0.38, h - 0.8, '#a7a399', 14);
      bxAt(x, h - 1.02, z, 1.7, 0.45, 1.7, '#9b978d');
      DPOST.push({ x, z });
      if ((Math.round(x / 9.2) + Math.round(z / 9.2)) % 3 === 0) {
        bxAt(x + 4.2, h - 0.86, z, 2.4, 0.06, 0.18, '#fff0d0', 0.3, 1);
        SRC.push({ x: x + 4.2, y: h - 1.6, z, c: '#ffe6c0', i: 18 });
      }
    }
  // towers: plain stone below, slatted stone screens above, slanting tops
  for (const o of TOW) {
    const E = edges(o.p),
      top = (q) => o.t[o.p.findIndex((a) => a === q)];
    let u = 0;
    for (const e of E) {
      const a = e.a,
        b = e.b,
        ta = top(a),
        tb = top(b),
        b1 = DKH + 4.2,
        U = (t, y) => [(u + t) / 7, y / 7],
        V = (t, y) => [(u + t) / 11, y / 11],
        w = (M, ya0, yb0, ya1, yb1, uf) =>
          Qd(
            M,
            [b[0], yb0, b[1]],
            [a[0], ya0, a[1]],
            [a[0], ya1, a[1]],
            [b[0], yb1, b[1]],
            [uf(e.L, yb0), uf(0, ya0), uf(0, ya1), uf(e.L, yb1)],
          );
      w(st, 0, 0, b1, b1, U);
      w(lo, b1, b1, ta - 1.6, tb - 1.6, V);
      w(st, ta - 1.6, tb - 1.6, ta, tb, U);
      u += e.L;
      if (e.L > 18) {
        eb(e, e.L * 0.24, 0.07, DKH + 3, 4.6, 4.6, 0.14, '#e6dfd3');
        eb(e, e.L * 0.66, 0.05, DKH + 1.55, 8.4, 3.1, 0.12, '#18212b');
        for (let i = 0; i <= 4; i++)
          eb(e, e.L * 0.66 - 4.2 + i * 2.1, 0.13, DKH + 1.55, 0.08, 3.1, 0.08, '#c8a08c');
        eb(e, e.L * 0.66, 0.5, DKH + 3.3, 9.4, 0.22, 1.2, '#9a4632');
        const q = at(e, e.L * 0.66, 1.6);
        SRC.push({ x: q[0], y: DKH + 2.6, z: q[1], c: '#ffe2b8', i: 26 });
        eb(e, e.L * 0.66, 0.16, DKH + 3.12, 7.6, 0.06, 0.08, '#ffe8c0', 1);
      }
    }
    roof(o.p, [], (q) => top(q) - 1.1, '#cfc5b6');
    SOL.push({ p: o.p, x: o.x, z: o.z, r: o.r });
    sign(o.n, o.x, Math.max(...o.t) + 4, o.z, 0.85);
  }
  const M = (m, map, x = {}) =>
    add(mesh3(m.v, m.u), new T.MeshStandardMaterial({ map, roughness: 0.86, ...x }), true);
  M(st, stoneT);
  M(lo, louT);
  M(so, null, { color: '#8f8b82' });
  for (const [x, y] of [
    [958, 447],
    [1007, 436],
    [1062, 392],
    [1100, 372],
    [1108, 356],
    [1152, 347],
    [1012, 360],
    [1030, 378],
  ]) {
    const w = W2([x, y]),
      h = deckY(w.x);
    bxAt(w.x, h + 0.27, w.z, 3.4, 0.5, 1.1, '#8f3f2c', 0.13);
    bxAt(w.x, h + 0.55, w.z, 3.5, 0.08, 1.2, '#c89680', 0.13);
  }
  {
    const w = W2([1003, 436]);
    sign('SKYWALK', w.x, 26, w.z, 0.8);
    const a = W2([925.2, 454]);
    boardAt('SKYWALK', a.x - 1.2, 1.5, a.z - 8.4, 4.4, 0.9, -Math.PI / 2 + 0.13, '#7a2e20', '#fff0dc');
  }
}
const LABC = [1062, 392];
let labTops = [];
function buildings(add) {
  const by = {},
    wallsOf = (k, p, y0, top, sh = 0.25) => {
      const v = [],
        uv = [],
        co = [];
      let run = ((((p[0][0] * 7.3) % 4) + 4) % 4) | 0;
      for (const [i, e] of edges(p).entries()) {
        const n = Math.max(1, Math.round(e.L / 3.7)),
          u0 = run / 4,
          u1 = (run + n) / 4,
          ta = top(e.a),
          tb = top(e.b),
          f = 15.6;
        run += n;
        const P = [
          [e.b[0], y0, e.b[1], u1, y0 / f],
          [e.a[0], y0, e.a[1], u0, y0 / f],
          [e.a[0], ta, e.a[1], u0, ta / f],
          [e.b[0], tb, e.b[1], u1, tb / f],
        ];
        for (const j of [0, 1, 2, 0, 2, 3]) {
          v.push(P[j][0], P[j][1], P[j][2]);
          uv.push(P[j][3], P[j][4]);
          const q = j < 2 && y0 < 1 ? 0.62 : 1;
          co.push(q, q, q);
        }
      }
      const g = mesh3(v, uv);
      g.setAttribute('color', new T.Float32BufferAttribute(co, 3));
      (by[k] ??= []).push(g);
    },
    roof = (p, hs, y, c) => {
      const pts = p.map((q) => new T.Vector2(q[0], q[1])),
        hh = hs.map((h) => h.map((q) => new T.Vector2(q[0], q[1]))),
        all = [...p, ...hs.flat()],
        tr = T.ShapeUtils.triangulateShape(pts, hh),
        v = [];
      for (const t of tr) {
        const P = t.map((i) => all[i]),
          cr = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]);
        for (const q of cr > 0 ? [P[0], P[2], P[1]] : P)
          v.push(q[0], typeof y === 'function' ? y(q) : y, q[1]);
      }
      put(mesh3(v), c);
    };
  for (const b of PB) {
    const k = styleOf(b),
      s = ST[k],
      H = b.h,
      p = b.p,
      E = edges(p),
      near = Math.hypot(b.x - X(690), b.z - Z(520)) < 330,
      fl = b.f,
      c = s.c,
      big = [...E].sort((a, b) => b.L - a.L),
      o = obb(p);
    const plain = (h = H) => {
        wallsOf(k, p, 0, () => h);
        for (const q of b.hs) wallsOf(k, q, 0, () => h);
        roof(p, b.hs, h, shade(s.rf, 0.84));
        ring(p, h - 0.2, 1.1, 0.25, s.rf);
        for (const q of b.hs) ring(q, h - 0.2, 1.1, 0.25, s.rf);
      },
      doors = () => {
        const e = big[0];
        for (const t of [e.L * 0.5]) {
          eb(e, t, 0.12, 1.5, 3, 3, 0.25, '#5a3a26');
          eb(e, t, 0.2, 1.5, 2.6, 2.7, 0.2, '#8a6a3c', 1);
          eb(e, t, 1.2, 3.5, 4.6, 0.25, 2.6, s.rf);
        }
      };
    if (s.x === 'facet') {
      const y0 = 5.6,
        dir = b.i * 1.9,
        tp = (q) => H + y0 + ((q[0] - b.x) * Math.cos(dir) + (q[1] - b.z) * Math.sin(dir)) * 0.24,
        q2 = off(p, -1.6);
      wallsOf(k, q2, y0, () => y0 + 4);
      wallsOf(k, p, y0 + 4, tp);
      ring(q2, y0 + 3.7, 0.35, 1.6, s.rf);
      roof(p, [], (q) => tp(q) - 1.1, '#c4c0b6');
      for (const e of E)
        if (e.L > 9)
          for (let t = 2.2; t < e.L - 1; t += 5.2) {
            const u = at(e, t, 0.35),
              h = tp(u);
            bxAt(u[0], (y0 + 4 + h) / 2, u[1], 0.3, h - y0 - 4, 0.7, '#d9553c', face(e));
          }
      continue;
    }
    if (s.x === 'lab') {
      skyDeck(add, wallsOf, roof);
      continue;
    }
    if (s.x === 'pitch') {
      const h = 7.2;
      wallsOf(k, p, 0, () => h);
      const g = new T.CylinderGeometry(0.01, 0.75, 4, 4);
      g.rotateY(Math.PI / 4);
      g.scale((o.w + 1.6) / 1.06, 1, (o.d + 1.6) / 1.06);
      g.rotateY(o.ry);
      g.translate(o.x, h + 2, o.z);
      put(g, shade(c, 0.8));
      eb(big[0], big[0].L / 2, 0.1, 1.2, 1.4, 2.4, 0.2, '#8a6a3c', 1);
      continue;
    }
    if (s.x === 'vault') {
      plain();
      const g = new T.CylinderGeometry(
        o.d / 2 - 1,
        o.d / 2 - 1,
        o.w - 2,
        26,
        1,
        false,
        -Math.PI / 2,
        Math.PI,
      );
      g.rotateZ(Math.PI / 2);
      g.rotateX((-Math.PI / 2) * 0);
      g.scale(1, 0.5, 1);
      g.rotateY(o.ry);
      g.translate(o.x, H + 0.2, o.z);
      put(g, c);
    } else if (s.x === 'saw') {
      plain();
      const n = 9;
      for (let i = 0; i < n; i++) {
        const g = new T.BufferGeometry(),
          w = (o.w / n) * 0.96,
          d = (o.d * 0.94) / 2,
          v = [];
        const a = [-w / 2, 0],
          q = [w / 2, 0],
          r = [w / 2, 3.2];
        for (const z of [-d, d]) v.push(a[0], 0, z, q[0], 0, z, r[0], 3.2, z);
        quad(v, [a[0], 0, -d], [a[0], 0, d], [r[0], 3.2, d], [r[0], 3.2, -d]);
        quad(v, [q[0], 0, d], [q[0], 0, -d], [r[0], 3.2, -d], [r[0], 3.2, d]);
        const m = mesh3(v);
        m.translate(-o.w / 2 + (o.w / n) * (i + 0.5), H + 0.6, 0);
        m.rotateY(o.ry);
        m.translate(o.x, 0, o.z);
        put(m, i % 2 ? c : s.rf);
      }
    } else if (s.x === 'gur') {
      plain();
      const dm = (x, z, y, r) => {
        const g = new T.SphereGeometry(r, 22, 14, 0, 6.3, 0, 1.8);
        g.scale(1, 1.15, 1);
        g.translate(x, y, z);
        put(g, '#fff6e0');
        const t = new T.ConeGeometry(r * 0.1, r * 0.9, 8);
        t.translate(x, y + r * 1.5, z);
        put(t, '#ffcf4a', 1);
      };
      bxAt(o.x, H + 1.8, o.z, o.w * 0.46, 2.6, o.d * 0.46, '#fdf8ec', o.ry);
      dm(o.x, o.z, H + 4.4, Math.min(o.w, o.d) * 0.23);
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const x = o.x + (Math.cos(o.ry) * i * o.w + Math.sin(o.ry) * j * o.d) * 0.33,
            z = o.z + (-Math.sin(o.ry) * i * o.w + Math.cos(o.ry) * j * o.d) * 0.33;
          cyAt(x, H + 1.6, z, 1, 1.1, 2, '#fdf8ec', 12);
          dm(x, z, H + 2.9, 1.3);
        }
      cyAt(b.x + o.w / 2 + 5, 13, b.z, 0.16, 0.24, 26, '#ff9a2a');
      const g = new T.ConeGeometry(1.7, 4.4, 3);
      g.rotateZ(-1.57);
      g.translate(b.x + o.w / 2 + 7.2, 24, b.z);
      put(g, '#ff8a1a');
      doors();
    } else {
      plain();
      if (k !== 'cos') doors();
    }
    if (s.x === 'slabs')
      for (let a = 1; a <= fl; a++) {
        ring(p, a * 3.9 - 0.35, 0.28, 1.35, a % 2 ? c : s.rf);
        if (near && a < fl) rail(p, a * 3.9 - 0.07, 1, 1.3, '#e8eef2');
      }
    if (s.x === 'tejas') {
      for (let a = 1; a <= fl; a++) {
        ring(p, a * 3.9 - 0.3, 0.26, 1.2, c);
        if (a < fl) rail(p, a * 3.9 - 0.04, 1, 1.15, '#dcdcd8');
      }
      for (const e of E) {
        if (e.L > 1.5) eb(e, e.L / 2, 0.06, 1.8, e.L, 3.6, 0.2, '#5a1c1a');
        if (e.L > 5) {
          const n = Math.max(1, Math.round(e.L / 7.4));
          for (let i = 0; i <= n; i++)
            eb(
              e,
              clamp((e.L * i) / n, 0.4, e.L - 0.4),
              1.05,
              3.9 + (H - 3.9) / 2 + 0.6,
              0.8,
              H - 2.7,
              0.5,
              '#80838a',
            );
        } else if (e.L > 2.2)
          eb(e, e.L / 2, 1.28, 3.9 + (H - 3.9) / 2 + 0.6, e.L * 0.96, H - 2.7, 0.12, '#f1f0ec');
      }
      ring(p, 3.7, 0.3, 2.4, '#8e9196');
      for (const e of E)
        if (e.L > 9)
          for (let t = 2; t < e.L; t += 5) {
            const q = at(e, t, 2);
            cyAt(q[0], 1.85, q[1], 0.22, 0.22, 3.7, '#7a7d84', 10);
          }
    }
    if (s.x === 'louvre')
      for (const e of E)
        if (e.L > 8) {
          const n = Math.max(1, Math.floor(e.L / 10));
          for (let i = 0; i < n; i++) {
            const t = (e.L * (i + 0.5)) / n;
            for (let j = 0; j < 9; j++)
              ibox(
                ...((q) => [q[0], 2.9 + H / 2, q[1]])(at(e, t - 1.7 + j * 0.42, 0.75)),
                0.16,
                H - 3.4,
                0.34,
                '#a3262a',
                face(e),
              );
            for (let a = 1; a <= fl; a += 2) eb(e, t, 0.45, a * 3.9, 3.9, 0.14, 0.7, '#8a2024');
          }
          for (let a = 1; a < fl; a++) eb(e, e.L / 2, 0.4, a * 3.9 - 0.1, e.L, 0.16, 0.8, '#b4b5b4');
        }
    if (s.x === 'shutter')
      for (const e of E)
        if (e.L > 4) {
          const n = Math.max(1, Math.round(e.L / 3.7)),
            bw = e.L / n;
          for (let i = 0; i < n; i++)
            for (let a = 0; a < fl; a++)
              for (const m of [-1, 1]) {
                const q = at(e, (i + 0.5) * bw + m * 1.15, 0.14);
                ibox(q[0], a * 3.9 + 2.1, q[1], 0.62, 2, 0.08, '#a83a34', face(e));
              }
        }
    if (s.x === 'vyan') {
      const v = [],
        cx = b.x,
        cz = b.z;
      for (const e of E) {
        const o = 0.9,
          q = [at(e, 0, o), at(e, e.L, o)],
          h = 1.1;
      }
      ring(p, H + 0.9, 0.3, 0.9, '#c4482c');
      for (const e of E)
        if (e.L > 7) {
          const n = Math.max(1, Math.round(e.L / 7.4));
          for (let i = 0; i <= n; i++) eb(e, (e.L * i) / n, 0.2, H / 2, 0.35, H, 0.5, '#f4efe2');
        }
      for (let a = 1; a <= fl; a++)
        ring(p, a * 3.9 - 0.7, a === fl ? 0.7 : 0.45, 0.4, a === fl ? '#8d9aaa' : '#ece6d6');
    }
    if (s.x === 'fins') {
      for (const e of E)
        if (e.L > 5) {
          const n = Math.max(1, Math.round(e.L / 7.4));
          for (let i = 0; i <= n; i++) eb(e, (e.L * i) / n, 0.5, H / 2 + 0.9, 0.45, H + 1.8, 1.2, c);
        }
      for (let a = 1; a < fl; a += 2) ring(p, a * 3.9 - 0.2, 0.22, 0.55, c);
    }
    if (s.x === 'crown') for (let a = 0; a < 2; a++) ring(p, H + 1.3 + a * 1.1, 0.35, 0.7 - a * 0.9, c);
    if (s.x === 'stairs')
      for (const e of big.slice(0, 2)) {
        const h = H + 4.5;
        eb(e, e.L / 2, 1.6, h / 2, 6, h, 3.4, c);
        for (let a = 0; a < fl; a++) eb(e, e.L / 2, 3.35, a * 3.9 + 2.2, 1.2, 2.6, 0.12, '#a88a54', 1);
      }
    if (s.x === 'arcade') {
      ring(p, 3.9, 0.45, 3, c);
      for (const e of E)
        if (e.L > 5) {
          const n = Math.max(1, Math.round(e.L / 5));
          for (let i = 0; i <= n; i++) {
            const q = at(e, (e.L * i) / n, 2.6);
            cyAt(q[0], 1.95, q[1], 0.22, 0.3, 3.9, c, 8);
          }
        }
    }
    if (s.x === 'portico')
      for (const e of big.slice(0, 2)) {
        eb(e, e.L / 2, 2.4, 5.8, 14, 1, 5, c);
        const g = new T.CylinderGeometry(0.01, 7.4, 2.6, 3);
        for (let i = 0; i < 4; i++) {
          const q = at(e, e.L / 2 - 5.6 + i * 3.73, 4.2);
          cyAt(q[0], 2.7, q[1], 0.42, 0.5, 5.4, c, 12);
        }
      }
    if (s.x === 'grid') {
      for (const e of E)
        if (e.L > 5) {
          const n = Math.max(1, Math.round(e.L / 5.5));
          for (let i = 0; i <= n; i++) eb(e, (e.L * i) / n, 0.6, H / 2, 0.28, H, 1.3, c);
        }
      for (let a = 1; a <= fl; a++) ring(p, a * 3.9 - 0.4, 0.24, 1.25, s.rf);
    }
    if (s.x === 'glass') {
      for (let a = 1; a <= fl; a++) ring(p, a * 3.9 - 0.3, 0.36, 0.4, c);
      const q = roofPts(b, 1, 6)[0] || [b.x, b.z];
      bxAt(q[0], H + 3, q[1], 11, 6, 9, '#c8b89a', o.ry);
      eb(big[0], big[0].L / 2, 3, 4.3, 15, 0.5, 7, c);
    }
    if (s.x === 'awning' || s.x === 'cos') {
      const pc = ['#d8402f', '#e8b830', '#2f8e62', '#3f7fd8', '#d8609a', '#8a5ad0'];
      let m = b.i;
      for (const e of E)
        if (e.L > 6 && k !== 'cos') {
          const n = Math.max(1, Math.round(e.L / 5));
          for (let i = 0; i < n; i++, m++) {
            const t = (e.L * (i + 0.5)) / n,
              w = (e.L / n) * 0.92;
            for (let j = 0; j < 6; j++) {
              const q = at(e, t - w / 2 + (w * (j + 0.5)) / 6, 1.25);
              bxAt(q[0], 3.15, q[1], w / 6, 0.09, 2.5, j % 2 ? '#f4efe6' : pc[m % 6], face(e), 0, 0.24);
            }
            eb(e, t, 0.08, 1.45, w * 0.82, 2.5, 0.16, m % 4 ? '#b98a4a' : '#4a3a3a', m % 4 > 0);
            if (m % 4)
              for (let j = 0; j < 3; j++) eb(e, t, 0.22, 0.9 + j * 0.6, w * 0.7, 0.1, 0.2, '#6a4a34');
            eb(e, t, 0.6, 0.55, w * 0.8, 1.1, 0.7, '#7a5638');
          }
        }
    }
    if (k === 'cos') {
      for (const e of E)
        if (e.L > 2.5) {
          const n = Math.max(1, Math.round(e.L / 4.2));
          for (let i = 0; i <= n; i++) {
            const t = clamp((e.L * i) / n, 0.5, e.L - 0.5);
            eb(e, t, 0.32, 2.4, 1.1, 4.8, 0.75, '#9c4228');
            for (const [o, y, h, rx] of [
              [0.8, 4.9, 2.2, 0],
              [1.15, 6.6, 1.8, 0.32],
              [1.75, 7.95, 1.5, 0.75],
            ]) {
              const q = at(e, t, o);
              bxAt(q[0], y, q[1], 0.24, h, 0.34, '#f4f2ec', face(e), 0, rx);
            }
          }
          eb(e, e.L / 2, 0.16, 4.55, e.L, 0.6, 0.4, '#9c4228');
        }
      ring(p, 8.3, 0.22, 2.3, '#e6dcc4');
      const nm = ['JUICE BAR', 'COFFEE', 'MOMOS', 'PHOTOCOPY', 'ICE CREAM', 'PIZZA', 'BOOKS', 'MAGGI POINT'],
        cl = [
          ['#b8281c', '#fff2c8'],
          ['#2a1a14', '#ffd34d'],
          ['#0f6a4a', '#ffffff'],
          ['#1f3fa0', '#ffffff'],
          ['#d8488a', '#fff'],
          ['#e8a020', '#2a1408'],
        ];
      let m = 0;
      for (const e of E)
        if (e.L > 9) {
          const n = Math.max(1, Math.round(e.L / 10));
          for (let i = 0; i < n; i++, m++) {
            const q = at(e, (e.L * (i + 0.5)) / n, 0.5);
            boardAt(nm[m % 8], q[0], 4.5, q[1], Math.min(7, (e.L / n) * 0.86), 1.25, face(e), ...cl[m % 6]);
          }
        }
      ring(p, 8.1, 0.3, 1.5, '#d8c0a0');
      rail(p, 8.4, 1, 1.4, '#4a3a34');
    }
    // roofs: tanks, stair heads, solar panels
    if (b.f > 2 && !['gur', 'vault', 'saw'].includes(s.x))
      for (const [i, q] of roofPts(b, near ? 6 : 3, 2.4).entries()) {
        if (i % 3 === 0) {
          cyAt(q[0], H + 2.1, q[1], 1.15, 1.15, 2.1, i % 2 ? '#e8e8ea' : '#1b1f2b', 14);
          bxAt(q[0], H + 0.7, q[1], 2.6, 0.9, 2.6, '#6a6a72', o.ry);
        } else if (i % 3 === 1) bxAt(q[0], H + 1.7, q[1], 3.4, 3.2, 3.4, shade(s.f.wall, 0.9), o.ry);
        else
          for (let j = 0; j < 3; j++)
            bxAt(
              q[0] + (j - 1) * 2.1 * Math.cos(o.ry),
              H + 1.1,
              q[1] - (j - 1) * 2.1 * Math.sin(o.ry),
              1.9,
              0.08,
              3,
              '#1c3568',
              o.ry,
              0,
              -0.4,
            );
      }
    if (b.n) sign(b.n.toUpperCase(), b.x, H + (s.x === 'gur' ? 17 : 8), b.z, near ? 0.8 : 1.05, '#ffffff');
  }
  // Anantam stands on one shared podium: glass below, a wide deck, red stairs
  {
    const g = [];
    wallsOf('podium', POD, 0, () => 5.2);
    roof(POD, [], 5.2, '#a4553f');
    ring(POD, 5, 0.55, 2.8, '#c9b8a8');
    rail(POD, 5.55, 1.1, 2.7, '#d0402c');
    for (const e of edges(POD)) {
      const n = Math.round(e.L / 7);
      for (let i = 0; i <= n; i++) {
        const q = at(e, (e.L * i) / n, 2.2);
        cyAt(q[0], 2.5, q[1], 0.34, 0.34, 5, '#d8ccc0', 10);
      }
      for (const t of [e.L * 0.25, e.L * 0.7]) {
        for (let i = 0; i < 11; i++)
          eb(e, t, 2.9 + i * 0.55, 5.2 - (i + 0.5) * 0.5, 11, 0.5, 0.62, i % 2 ? '#b8341f' : '#c94a30');
        const A = at(e, t - 5.6, 2.8),
          B = at(e, t + 5.6, 2.8),
          C = at(e, t + 5.6, 9),
          D = at(e, t - 5.6, 9),
          P = W3([A, B, C, D].map((q) => [q[0], q[1]]).map((q) => [q[0] / 1.28 + 800, q[1] / 1.28 + 480]));
        SOL.push({ p: P, x: (A[0] + C[0]) / 2, z: (A[1] + C[1]) / 2, r: 7.2 });
      }
    }
  }
  ST.podium = {
    f: {
      wall: '#b8aca0',
      win: 'sq',
      ww: 118,
      wh: 104,
      wy: 12,
      pan: 4,
      lit: 0.7,
      glass: '#27405a',
      mull: '#d8ccc0',
    },
  };
  for (const b of PB) {
    const k = styleOf(b),
      s = ST[k],
      f = s.f;
    if (['facet', 'lab', 'gate', 'awning', 'pitch', 'gur'].includes(s.x) || f.jaali || f.win === 'round')
      continue;
    const far_ = Math.hypot(b.x - X(690), b.z - Z(520)),
      near = far_ < 240,
      q = 128,
      w = (f.ww || 56) / q,
      d = f.wh || 62,
      wy = f.wy ?? 26,
      y0 = ((q - wy - d) / q) * 3.9,
      y1 = ((q - wy) / q) * 3.9,
      sh = (f.fin ? (f.finW || 14) / 2 : 0) / q,
      cw = f.shade || shade(real(f.wall), 1.02);
    if (far_ > 420) continue;
    let c = 0;
    for (const p of [b.p, ...(near ? b.hs : [])])
      for (const e of edges(p)) {
        const n = Math.max(1, Math.round(e.L / 3.7)),
          bw = e.L / n;
        if (e.L < 2.4 || (!near && n < 3)) continue;
        for (let a = 0; a < b.f; a++)
          for (let i = 0; i < n; i++) {
            const t = (i + 0.5) * bw + sh * bw,
              W = w * bw,
              ry = face(e),
              yb = a * 3.9,
              pt = (o, u = 0) => at(e, t + u, o);
            if (a === 0 && (s.x === 'cos' || s.x === 'tejas')) continue;
            let r = pt(0.24);
            if (!f.balc || a % 2 === 0 || !near) ibox(r[0], yb + y1 + 0.24, r[1], W + 0.5, 0.09, 0.5, cw, ry);
            if (near) {
              r = pt(0.07);
              ibox(r[0], yb + y0 - 0.1, r[1], W + 0.24, 0.09, 0.2, shade(real(f.wall), 1.08), ry);
              if (f.hi && b.r < 140)
                for (const m of [-1, 1]) {
                  r = pt(0.04, m * (W / 2 + 0.04));
                  ibox(r[0], yb + (y0 + y1) / 2, r[1], 0.09, y1 - y0 + 0.1, 0.1, f.frame || '#d8d4cc', ry);
                }
              if ((c++ * 7 + a * 3) % 11 < 2) {
                r = pt(0.3, W / 2 + 0.62);
                ibox(r[0], yb + y0 + 0.35, r[1], 0.82, 0.56, 0.34, '#dcdcd8', ry);
                r = pt(0.48, W / 2 + 0.55);
                ibox(r[0], yb + y0 + 0.35, r[1], 0.44, 0.44, 0.02, '#3a3d42', ry);
                r = pt(0.2, W / 2 + 0.62);
                ibox(r[0], yb + y0 + 0.03, r[1], 0.7, 0.04, 0.4, '#5a5c60', ry);
              }
            }
          }
      }
  }
  {
    const t = cvs(256, 128, (g) => {
      g.clearRect(0, 0, 256, 128);
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 256, 7);
      g.fillRect(0, 104, 256, 6);
      for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 12, 0, 6, 128);
    });
    t.wrapS = T.RepeatWrapping;
    const m = new T.MeshStandardMaterial({
      map: t,
      alphaTest: 0.35,
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.5,
      metalness: 0.4,
    });
    add(mergeGeometries(RAIL), m, false);
  }
  for (const k in by) {
    const m = add(mergeGeometries(by[k]), facade(ST[k].f), true);
    m.name = k;
  }
}

const DET = [],
  C0 = new T.Color(),
  put = (g, c, em) => {
    g = g.index ? g.toNonIndexed() : g;
    const n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    C0.set(em ? c : real(c, 0.72, 0.86));
    for (let i = 0; i < n; i++) a.set([C0.r, C0.g, C0.b], i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    (em ? GLOW : DET).push(g);
  },
  bxAt = (x, y, z, w, h, d, c, ry = 0, em, rx = 0) => {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    put(g, c, em);
  },
  cyAt = (x, y, z, a, b, h, c, n = 10, em) => {
    const g = new T.CylinderGeometry(a, b, h, n);
    g.translate(x, y, z);
    put(g, c, em);
  };
/* many plain boxes, drawn together */
const BX = [],
  ibox = (x, y, z, w, h, d, c, ry = 0, rx = 0) => BX.push([x, y, z, w, h, d, c, ry, rx]);
function flushBoxes() {
  const cel = {},
    g = new T.BoxGeometry(1, 1, 1),
    m = wear(new T.MeshStandardMaterial({ roughness: 0.85 })),
    M = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, 'YXZ');
  for (const b of BX) (cel[Math.floor(b[0] / 170) + ',' + Math.floor(b[2] / 170)] ??= []).push(b);
  for (const k in cel) {
    const L = cel[k],
      I = new T.InstancedMesh(g, m, L.length);
    L.forEach((b, i) => {
      e.set(b[8], b[7], 0);
      M.compose(new T.Vector3(b[0], b[1], b[2]), q.setFromEuler(e), new T.Vector3(b[3], b[4], b[5]));
      I.setMatrixAt(i, M);
      I.setColorAt(i, C0.set(real(b[6], 0.72, 0.86)));
    });
    I.computeBoundingSphere();
    I.castShadow = I.receiveShadow = true;
    sc.add(I);
  }
}
const progress = async (k, t) => {
  const e = $('ld');
  if (e) {
    e.firstChild.style.width = k * 100 + '%';
    $('ldt').textContent = t;
  }
  await new Promise((r) => setTimeout(r, 16));
};
async function build() {
  await progress(0.05, 'Loading the map');
  await loadMap();
  await progress(0.12, 'Loading textures');
  await loadTex();
  R = new T.WebGLRenderer({ canvas: $('w'), antialias: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.toneMapping = T.AgXToneMapping;
  sc = new T.Scene();
  sc.fog = new T.FogExp2('#121826', 0.0036);
  cam = new T.PerspectiveCamera(58, 1, 0.15, 3000);
  makeSky();
  hemi = new T.HemisphereLight('#8ea4ff', '#2b3350', 1);
  sc.add(hemi);
  moon = new T.DirectionalLight('#c3d0ff', 2);
  moon.castShadow = true;
  moon.shadow.mapSize.set(3072, 3072);
  Object.assign(moon.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 420 });
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.06;
  moon.shadow.radius = 2.2;
  sc.add(moon, moon.target);
  for (let i = 0; i < 4; i++) {
    const l = new T.PointLight('#ffb868', 0, 26, 1.7);
    sc.add(l);
    lampL.push(l);
  }
  const add = (g, m, sh) => {
    const q = new T.Mesh(g, m);
    q.receiveShadow = true;
    q.castShadow = !!sh;
    sc.add(q);
    return q;
  };
  const fp = W2(FIRE);
  U.fire.value = new T.Vector2(fp.x, fp.z);
  U.pl.value = new T.Vector2();
  // ground: every surface is a photographed or worked-out texture, chosen by the map
  const nzc = document.createElement('canvas');
  nzc.width = nzc.height = 256;
  {
    const g = nzc.getContext('2d'),
      im = g.createImageData(256, 256);
    const L = [4, 8, 16, 32, 64].map((n) => {
      const a = [...Array(n * n)].map(() => rnd());
      return (x, y) => {
        const u = (x / 256) * n,
          v = (y / 256) * n,
          i = Math.floor(u),
          j = Math.floor(v),
          f = u - i,
          k = v - j,
          A = (p, r) => a[(r % n) * n + (p % n)],
          F = f * f * (3 - 2 * f),
          Kk = k * k * (3 - 2 * k);
        return lerp(lerp(A(i, j), A(i + 1, j), F), lerp(A(i, j + 1), A(i + 1, j + 1), F), Kk);
      };
    });
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        let v = 0,
          w = 0.5;
        for (const f of L) {
          v += f(x, y) * w;
          w *= 0.62;
        }
        v /= 1.19;
        const o = (y * 256 + x) * 4,
          n = rnd();
        im.data[o] = v * 255;
        im.data[o + 1] = n * 255;
        im.data[o + 2] = (v * 0.6 + n * 0.4) * 255;
        im.data[o + 3] = 255;
      }
    g.putImageData(im, 0, 0);
  }
  const noi = new T.CanvasTexture(nzc);
  noi.wrapS = noi.wrapT = T.RepeatWrapping;
  const mt = (i) => {
    const t = new T.Texture(i);
    t.colorSpace = T.NoColorSpace;
    t.flipY = false;
    t.generateMipmaps = false;
    t.minFilter = t.magFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  const gm = new T.MeshStandardMaterial({ color: '#ffffff' }),
    un = {
      m1: { value: mt(im1) },
      m2: { value: mt(im2) },
      nz: { value: noi },
      bb: { value: new T.Vector4(MX0, MZ0, MXW, MZW) },
      ut: U.t,
      uf: U.fire,
      uc: U.cut,
      tG: { value: tex('grass', 1) },
      tD: { value: tex('dirt', 1) },
      nD: { value: tex('dirtn') },
      tA: { value: tex('asph', 1) },
      nA: { value: tex('asphn') },
      tP: { value: tex('pave', 1) },
      nP: { value: tex('paven') },
      tC: { value: tex('plas') },
      nW: { value: tex('watn') },
      wetk: { value: 1 },
    };
  sc.userData.ground = un;
  gm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, un);
    s.vertexShader =
      'varying vec2 gp;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngp=(modelMatrix*vec4(position,1.)).xz;',
      );
    s.fragmentShader =
      'varying vec2 gp;uniform sampler2D m1,m2,nz,tG,tD,nD,tA,nA,tP,nP,tC,nW;uniform vec4 bb;uniform float ut,uc,wetk;uniform vec2 uf;float grg;vec3 gn;float gwt;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
 vec2 uvm=(gp-bb.xy)/bb.zw;vec3 A=vec3(-9.),B=vec3(-9.);if(uvm.x>.002&&uvm.y>.002&&uvm.x<.998&&uvm.y<.998){A=(texture2D(m1,uvm).rgb*255.-128.)/16.*.648;B=(texture2D(m2,uvm).rgb*255.-128.)/16.*.648;}
 vec4 n1=texture2D(nz,gp*.012),n2=texture2D(nz,gp*.09),n3=texture2D(nz,gp*.45);float wig=(n3.r-.5)*.5+(n2.r-.5)*.5;
 vec3 g1=texture2D(tG,gp*.42).rgb,g2=texture2D(tG,gp.yx*.097+.3).rgb;vec3 tg=mix(g1,g2,.42)*(.75+.9*n2.r);
 vec3 dt=mix(texture2D(tD,gp*.36).rgb,texture2D(tD,gp.yx*.083).rgb,.4);vec2 dn=texture2D(nD,gp*.36).rg*2.-1.;
 float gk=smoothstep(.36,.56,n1.r*.65+n2.r*.35+(g1.g-.12)*.6);
 vec3 earth=mix(dt*vec3(1.75,1.6,1.35),tg*vec3(1.35,1.25,.95),gk*.9);
 vec3 grass=mix(tg*vec3(1.12,1.32,.94),dt*1.3,smoothstep(.60,.75,n2.r)*.35);
 vec3 fld=mix(tg,dt*1.35,smoothstep(.42,.62,n2.r*.5+n1.r*.5)*.7*step(gp.y,40.))*mix(vec3(1.22,1.46,1.02),vec3(1.12,1.38,.97),smoothstep(-.12,.12,sin(dot(gp,vec2(.9914,.1305))*.7)));
 float pc=texture2D(tC,gp*.3).r*.6+texture2D(tC,gp*.043).r*.5;vec2 tq=fract(gp/1.2);float jt=min(min(tq.x,1.-tq.x),min(tq.y,1.-tq.y));vec3 tile=vec3(.36,.345,.32)*pc*(.93+.14*texture2D(nz,floor(gp/1.2)*.137).g)*mix(.45,1.,smoothstep(.004,.014,jt));
 mat2 pr=mat2(.9914,-.1305,.1305,.9914);vec2 pu=pr*gp*.62;vec3 pth=texture2D(tP,pu).rgb*vec3(1.05,1.02,1.)*(.72+.45*n2.r);vec2 pn=texture2D(nP,pu).rg*2.-1.;
 vec3 asp=mix(texture2D(tA,gp*.5).rgb,texture2D(tA,gp.yx*.113+.4).rgb,.45)*(.62+.6*n2.r);vec2 an=texture2D(nA,gp*.5).rg*2.-1.;float patch_=step(.66,n1.r+(n2.r-.5)*.1);asp*=mix(1.,.68,patch_);
 vec3 c=earth;grg=.96;vec2 nn=dn*.8;float aa=.05,k;
 k=smoothstep(-aa,aa,B.g+wig*.3);c=mix(c,fld,k);nn*=1.-k*.5;c=mix(c,vec3(.62),smoothstep(-aa,aa,B.g)*(1.-smoothstep(.10,.16,abs(B.g-.7)))*smoothstep(.25,.5,n3.r)*.7);
 k=smoothstep(-.4,.4,A.r+wig);c=mix(c,grass,k);nn*=1.-k*.4;
 k=smoothstep(-.03,.03,B.r);c=mix(c,tile,k);nn=mix(nn,(texture2D(nz,gp*2.).rg-.5)*.1,k);grg=mix(grg,.72,k);
 k=smoothstep(-.17,-.15,A.g);c=mix(c,vec3(.40,.385,.36)*pc*mix(.5,1.,smoothstep(.01,.03,abs(fract((gp.x+gp.y*.13)/.9)-.5))),k);nn*=1.-k;k=smoothstep(-.02,.02,A.g);c=mix(c,pth,k);nn=mix(nn,pn*1.1,k);grg=mix(grg,.78,k);float sand=smoothstep(.45,.0,A.g)*k*smoothstep(.4,.6,n3.r);c=mix(c,dt*1.5,sand*.6);
 float leaf=smoothstep(.60,.9,texture2D(nz,gp*.9).g)*0.;
 k=smoothstep(-.27,-.25,A.b);float cu=(gp.x+gp.y*.3)/1.5;vec3 kc=mix(vec3(.66,.61,.38),vec3(.10),step(.5,fract(cu)))*(.7+.5*n3.r)*pc;kc*=mix(.4,1.,smoothstep(.0,.02,abs(fract(cu*2.)-.5)*.5));c=mix(c,kc,k);nn*=1.-k;nn+=vec2(0.);grg=mix(grg,.8,k);
 k=smoothstep(-.03,.0,A.b);c=mix(c,asp,k);nn=mix(nn,an*.9,k);grg=mix(grg,.86,k);float gut=smoothstep(.45,.0,A.b)*k;c=mix(c,c*.62+dt*.25,gut*.75);
 float ln=k*(1.-smoothstep(.045,.06,abs(A.b-.55)));c=mix(c,vec3(.62,.61,.57),ln*.75*smoothstep(.38,.55,n3.r*.5+n2.r*.55));
 float pud=k*smoothstep(.60,.70,n1.r*.45+n2.r*.6)*wetk;c*=1.-.45*pud;grg=mix(grg,.10,pud);nn*=1.-.93*pud;
 float ws=smoothstep(-1.5,-.1,B.b+wig*.6);c=mix(c,dt*vec3(1.1,1.,.85),ws*.85);grg=mix(grg,.55,ws);gwt=smoothstep(-.05,.1,B.b);if(gwt>0.){vec2 q=texture2D(nW,gp*.055+vec2(ut*.010,ut*.006)).rg+texture2D(nW,gp.yx*.13-vec2(ut*.014,ut*.009)).rg-1.;nn=mix(nn,q*.15,gwt);c=mix(c,mix(dt*.32,vec3(.052,.070,.036),smoothstep(.1,2.2,B.b)),gwt);grg=mix(grg,.035,gwt);}
 diffuseColor.rgb=c;gn=normalize(vec3(nn.x,1.,-nn.y));`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=grg;')
        .replace(
          '#include <normal_fragment_maps>',
          '{float fd=smoothstep(110.,15.,length(vViewPosition));vec3 g_=normalize(mix(vec3(0.,1.,0.),gn,mix(fd,1.,gwt)));normal=normalize((viewMatrix*vec4(g_,0.)).xyz);}',
        );
  };
  const gd = add(new T.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), gm);
  gd.position.y = 0;
  await progress(0.3, 'Building the hostels');
  buildings(add);
  await progress(0.62, 'Planting trees');
  campus(add);
  flushBoxes();
  await progress(0.8, 'Lighting the lamps');
  {
    const cel = {},
      dm = wear(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85 }));
    for (const g of DET) {
      const p = g.attributes.position;
      (cel[Math.floor(p.getX(0) / 170) + ',' + Math.floor(p.getZ(0) / 170)] ??= []).push(g);
    }
    for (const k in cel) add(mergeGeometries(cel[k]), dm, true);
  }
  sc.userData.glow = add(mergeGeometries(GLOW), new T.MeshBasicMaterial({ vertexColors: true, fog: true }));
  // grass that follows the player around: thin bent blades in small bunches
  {
    const n = 15000,
      g = new T.InstancedBufferGeometry(),
      v = [],
      ix = [],
      o = new Float32Array(n * 4);
    for (let b = 0; b < 4; b++) {
      const a = b * 1.7,
        dx = Math.cos(a) * 0.07,
        dz = Math.sin(a) * 0.07,
        q = a + 1,
        cx = Math.cos(q),
        cz = Math.sin(q),
        w = 0.011,
        h = 0.8 + (b % 2) * 0.35,
        be = 0.16 + b * 0.05,
        s = v.length / 3;
      for (let i = 0; i < 3; i++) {
        const k = i / 3,
          ww = w * (1 - k * 0.45);
        for (const m of [-1, 1])
          v.push(dx - cz * ww * m + cx * be * k * k, h * k * 0.34, dz + cx * ww * m + cz * be * k * k);
      }
      v.push(dx + cx * be, h * 0.34, dz + cz * be);
      ix.push(
        s,
        s + 1,
        s + 2,
        s + 1,
        s + 3,
        s + 2,
        s + 2,
        s + 3,
        s + 4,
        s + 3,
        s + 5,
        s + 4,
        s + 4,
        s + 5,
        s + 6,
      );
    }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    for (let i = 0; i < n; i++) o.set([rnd() * 44, rnd() * 44, 0.55 + rnd() * 0.75, rnd()], i * 4);
    g.setAttribute('o', new T.InstancedBufferAttribute(o, 4));
    g.instanceCount = n;
    const m = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        m1: un.m1,
        m2: un.m2,
        nz: un.nz,
        bb: un.bb,
        ut: U.t,
        pl: U.pl,
        uf: U.fire,
        sun: U.sun,
        amb: U.amb,
        sd: U.sd,
        fc: U.fogC,
        fd: U.fogD,
        L0: { value: new T.Vector4() },
        L1: { value: new T.Vector4() },
      },
      vertexShader: `attribute vec4 o;uniform vec2 pl,uf;uniform vec4 bb,L0,L1;uniform sampler2D m1,m2,nz;uniform float ut;uniform vec3 sun,amb,sd;varying vec3 c;varying float dz;void main(){vec2 w=o.xy+floor((pl-o.xy)/44.+.5)*44.;vec2 u=(w-bb.xy)/bb.zw;vec3 A=(texture2D(m1,u).rgb*255.-128.)/16.,B=(texture2D(m2,u).rgb*255.-128.)/16.;float gz=texture2D(nz,w*.012).r*.65+texture2D(nz,w*.09).r*.35;float park=smoothstep(-.5,.5,A.r);float k=step(A.g,-.4)*step(A.b,-.6)*step(B.r,-.2)*step(B.b,-1.6);k*=mix(smoothstep(.40,.56,gz+o.w*.06)*.8,1.,park);k*=mix(1.,.36,smoothstep(-.2,.2,B.g));float d=length(w-pl);k*=smoothstep(22.,15.,d);float r=o.w*6.28;mat2 m=mat2(cos(r),-sin(r),sin(r),cos(r));vec3 p=position*o.z*k;p.xz=m*p.xz;float h=position.y;p.xz+=normalize(w-pl+.001)*smoothstep(.9,.1,d)*h*1.1;p.y*=1.-.6*smoothstep(.7,.1,d);p.xz+=vec2(sin(ut*1.7+w.x*.5+w.y*.3),cos(ut*1.3+w.y*.4))*.10*h*h*6.*o.z*.3;vec3 al=mix(vec3(.055,.075,.022),mix(vec3(.13,.17,.045),vec3(.22,.20,.085),o.w*o.w),h*2.7);vec3 li=amb*(.35+h*1.6)*.36+sun*(.10+h*.75)*.32*max(sd.y,.15);vec3 W=vec3(w.x,0.,w.y)+p;for(int i=0;i<2;i++){vec4 q=i==0?L0:L1;float e=distance(vec3(q.x,q.y,q.z),W);li+=vec3(1.,.62,.30)*q.w/(1.+e*e)*(.25+h*1.4);}li+=vec3(1.,.36,.08)*smoothstep(16.,2.,length(w-uf))*h*2.;c=al*li*1.55;vec4 mv=viewMatrix*vec4(W,1.);dz=-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:
        'varying vec3 c;varying float dz;uniform vec3 fc;uniform float fd;void main(){gl_FragColor=vec4(mix(fc,c*1.5,exp(-fd*fd*dz*dz)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    tufts = new T.Mesh(g, m);
    tufts.frustumCulled = false;
    sc.add(tufts);
  }
  // fireflies in the park
  {
    const n = 110,
      p = new Float32Array(n * 3),
      c = W2([830, 560]);
    for (let i = 0; i < n; i++)
      p.set([c.x + (rnd() - 0.5) * 170, 0.6 + rnd() * 3.4, c.z + (rnd() - 0.5) * 120], i * 3);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    flies = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { t: U.t },
        vertexShader:
          'uniform float t;varying float a;void main(){vec3 p=position;p.x+=sin(t*.7+position.z)*1.6;p.y+=sin(t*1.1+position.x)*.6;p.z+=cos(t*.6+position.x)*1.6;a=pow(max(0.,.5+.5*sin(t*2.2+position.x*3.)),3.);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(9.,70./-m.z);}',
        fragmentShader:
          'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.85,1.,.35)*1.6,a*smoothstep(.5,.0,d));}',
      }),
    );
    flies.frustumCulled = false;
    sc.add(flies);
  }
  beam = new T.Mesh(
    new T.CylinderGeometry(0.7, 0.7, 90, 20, 1, true),
    new T.MeshBasicMaterial({
      color: '#ffd34d',
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  );
  beam.position.y = 45;
  sc.add(beam);
  makePost();
  setTime('night');
  await progress(0.92, 'Almost there');
}
const sign = (n, x, y, z, s = 1) => {
  const t = cvs(512, 112, (g) => {
      g.font = '72px VT323';
      const m = Math.min(506, g.measureText(n).width + 44);
      g.fillStyle = '#1a1e35d8';
      g.beginPath();
      g.rect(256 - m / 2, 14, m, 84);
      g.fill();
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.fillText(n, 256, 75, 470);
    }),
    q = new T.Sprite(
      new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, sizeAttenuation: true }),
    );
  q.position.set(x, y, z);
  q.scale.set(20 * s, 4.4 * s, 1);
  sc.add(q);
  (sc.userData.signs ??= []).push(q);
  return q;
};
/* a board fixed to a wall or post: lit at night */
const boardAt = (n, x, y, z, w, h, ry, bg, fg, plain, font = '600 {}px Poppins') => {
  const t = cvs(512, Math.round((512 * h) / w), (g, W, H) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      if (!plain) {
        const q = g.createLinearGradient(0, 0, 0, H);
        q.addColorStop(0, '#fff3');
        q.addColorStop(0.5, '#fff0');
        q.addColorStop(1, '#0004');
        g.fillStyle = q;
        g.fillRect(0, 0, W, H);
        g.strokeStyle = '#d8d8d8';
        g.lineWidth = 7;
        g.strokeRect(3, 3, W - 6, H - 6);
      }
      g.fillStyle = fg;
      g.font = font.replace('{}', H * 0.52);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(n, W / 2, H * 0.54, W - 50);
    }),
    q = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({
        map: t,
        emissive: '#fff',
        emissiveMap: t,
        emissiveIntensity: 0.8,
        roughness: 0.4,
      }),
    );
  q.position.set(x, y, z);
  q.rotation.y = ry;
  sc.add(q);
  (sc.userData.boards ??= []).push(q.material);
  return q;
};
