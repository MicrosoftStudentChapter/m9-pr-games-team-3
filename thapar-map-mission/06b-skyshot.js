/* ---------- the skyshot: lit at Nirvana, it bursts into a Makeathon poster in the sky ---------- */
const SKY = { w: 20, h: 11.25, burst: 1.05, hold: 9.5, loop: 14 };
let sky = null;
/* the cake of tubes that is lit; s = size */
function skyshotBox(s = 1) {
  const g = new T.Group(),
    add = (m, x, y, z) => {
      m.position.set(x * s, y * s, z * s);
      m.scale.setScalar(s);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    },
    wrap = cvs(512, 256, (c) => {
      c.fillStyle = '#b3261e';
      c.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * 6.283;
        c.fillStyle = i % 2 ? '#ffc93a' : '#e8461f';
        c.beginPath();
        c.moveTo(256, 128);
        c.lineTo(256 + Math.cos(a) * 420, 128 + Math.sin(a) * 420);
        c.lineTo(256 + Math.cos(a + 0.12) * 420, 128 + Math.sin(a + 0.12) * 420);
        c.fill();
      }
      c.fillStyle = '#1c2450';
      c.fillRect(56, 78, 400, 100);
      c.fillStyle = '#fff';
      c.font = '96px VT323';
      c.textAlign = 'center';
      c.fillText('SKY SHOT', 256, 156);
    });
  add(
    new T.Mesh(new T.BoxGeometry(1.5, 0.95, 1.5), new T.MeshStandardMaterial({ map: wrap, roughness: 0.6 })),
    0,
    0.6,
    0,
  );
  add(new T.Mesh(new T.BoxGeometry(1.9, 0.12, 1.9), lam('#7a5c3c')), 0, 0.06, 0);
  for (let i = 0; i < 25; i++) {
    const x = ((i % 5) - 2) * 0.27,
      z = (Math.floor(i / 5) - 2) * 0.27;
    add(
      new T.Mesh(new T.CylinderGeometry(0.115, 0.115, 0.2, 14), lam(i % 2 ? '#d8b23a' : '#c23a2a')),
      x,
      1.14,
      z,
    );
    add(new T.Mesh(new T.CircleGeometry(0.085, 12).rotateX(-Math.PI / 2), lam('#15110e')), x, 1.245, z);
  }
  const f = add(new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.55, 6), lam('#3f8a4a')), 0.86, 0.95, 0.3);
  f.rotation.z = -0.7;
  return g;
}
/* what the poster says */
function posterPic(g, w, h, dots) {
  const u = w / 1280,
    text = (t, y, s, c, f = 'Sixtyfour') => {
      g.font = s * u + 'px ' + f;
      g.fillStyle = c;
      g.fillText(t, w / 2, y * u, 1150 * u);
    };
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  if (dots) g.fillStyle = '#000';
  else {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#171a35');
    q.addColorStop(1, '#2b3a86');
    g.fillStyle = q;
  }
  g.fillRect(0, 0, w, h);
  g.strokeStyle = dots ? '#8fa2ff' : '#5a6690';
  g.lineWidth = 16 * u;
  g.strokeRect(14 * u, 14 * u, w - 28 * u, h - 28 * u);
  text('MICROSOFT LEARN STUDENT CHAPTER', 118, 64, '#a6e3d7', 'VT323');
  if (!dots) for (let i = 7; i > 0; i--) text('MAKEATHON', 330 + i * 2.4, 148, '#1f3df5');
  text('MAKEATHON', 330, 148, '#ffffff');
  if (!dots) for (let i = 6; i > 0; i--) text('9.0', 494 + i * 2.4, 128, '#1f3df5');
  text('9.0', 494, 128, '#ffffff');
  text('30-31 January 2027', 588, 78, '#ffdb66', 'VT323');
  text('Thapar Institute, Patiala', 660, 60, '#e6e6fa', 'VT323');
}
function makeSkyshot() {
  const f = W2(FIRE),
    box = skyshotBox();
  box.position.set(f.x, 0, f.z);
  box.rotation.y = 0.5;
  sc.add(box);
  const g = new T.Group(),
    paper = new T.Mesh(
      new T.PlaneGeometry(SKY.w, SKY.h),
      new T.MeshBasicMaterial({
        map: cvs(1280, 720, (c) => posterPic(c, 1280, 720)),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
        side: T.DoubleSide,
      }),
    );
  // each spark flies from the burst to one dot of the poster
  const W = 384,
    H = 216,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  posterPic(x, W, H, true);
  const px = x.getImageData(0, 0, W, H).data,
    P = [],
    C = [],
    K = [],
    S = [],
    on = [],
    dot = (p, col, k) => {
      P.push(...p);
      C.push(...col);
      K.push(k);
      S.push(rnd(), rnd());
    };
  for (let i = 0; i < W * H; i++) if (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2] > 300) on.push(i);
  for (let n = 0; n < 4200; n++) {
    const i = on[Math.floor(rnd() * on.length)];
    dot(
      [((i % W) / W - 0.5) * SKY.w, (0.5 - Math.floor(i / W) / H) * SKY.h, 0.1],
      [px[i * 4] / 255, px[i * 4 + 1] / 255, px[i * 4 + 2] / 255],
      0,
    );
  }
  for (let n = 0; n < 70; n++) dot([0, 0, 0], [1, 0.75, 0.35], 1);
  for (let n = 0; n < 520; n++) {
    const u = rnd() * 2 - 1,
      a = rnd() * 6.283,
      s = Math.sqrt(1 - u * u);
    dot([s * Math.cos(a), u, s * Math.sin(a)], n % 2 ? [1, 0.82, 0.3] : [0.45, 0.6, 1], 2);
  }
  const b = new T.BufferGeometry();
  b.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  b.setAttribute('col', new T.Float32BufferAttribute(C, 3));
  b.setAttribute('k', new T.Float32BufferAttribute(K, 1));
  b.setAttribute('s', new T.Float32BufferAttribute(S, 2));
  const dots = new T.Points(
    b,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { q: { value: -1 }, o: { value: new T.Vector3() }, z: { value: 1 } },
      vertexShader: `attribute vec3 col;attribute float k;attribute vec2 s;uniform float q,z;uniform vec3 o;varying vec3 c;varying float a;
void main(){
  vec3 p=position;float t=q-${SKY.burst.toFixed(2)};a=0.;float w=5.;
  if(k<.5){
    float e=1.-exp(-max(t,0.)*(2.2+s.x*1.6));
    vec3 v=vec3(sin(s.x*40.),cos(s.y*50.),sin(s.y*30.))*(1.-e)*3.;
    p=position*e+v*smoothstep(0.,.25,t);
    float l=max(0.,q-${(SKY.hold - 1.6).toFixed(2)}-s.x*.5);
    p+=vec3((s.y-.5)*l*1.5,-1.6*l*l,(s.x-.5)*l);
    float h=mix(1.,.1+.16*sin(q*7.+s.y*60.),smoothstep(1.2,2.4,t));
    a=step(0.,t)*h*max(0.,1.-l/1.4);c=mix(vec3(1.,.9,.7),col,smoothstep(.2,1.2,t))*1.7;
  }else if(k<1.5){
    float d=s.x*.34,u=clamp((q-d)/${SKY.burst.toFixed(2)},0.,1.);
    p=mix(o,vec3(0.),1.-(1.-u)*(1.-u))+vec3((s.y-.5),(s.x-.5),0.)*d*1.2;
    a=step(.001,u)*(1.-step(1.,u))*(1.-s.x*.8);c=col*2.6;w=7.;
  }else{
    float n=1.-exp(-max(t,0.)*2.8);p=position*9.*n-vec3(0.,1.3*t*t,0.);
    a=step(0.,t)*max(0.,1.-t/1.7);a*=a;c=mix(vec3(1.),col,min(1.,t*3.))*2.4;w=7.;
  }
  vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(w*22.*z/-m.z,1.5,16.)*step(.01,a);
}`,
      fragmentShader:
        'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,a*smoothstep(.5,.08,d));}',
    }),
  );
  dots.frustumCulled = paper.frustumCulled = false;
  paper.renderOrder = 4;
  dots.renderOrder = 5;
  g.add(paper, dots);
  g.visible = false;
  sc.add(g);
  fireM = box;
  sky = { g, paper, dots, f };
}
/* seconds since the skyshot was lit, or -1. On the first screen it fires again and again. */
const skyQ = (t, play) => {
  if (play) {
    const q = (performance.now() - winAt) / 1000;
    return G.res === 'win' && q < SKY.hold ? q : -1;
  }
  if (mode === 'over' && G.res !== 'win') return -1;
  const q = t % SKY.loop;
  return calm ? 4 : q < SKY.hold ? q : -1;
};
function drawSky(t, play) {
  const q = sky.q ?? skyQ(t, play),
    { g, paper, dots, f } = sky,
    on = q >= 0,
    lift = play ? 1 : 0.5,
    a = Math.atan2(cam.position.x - f.x, cam.position.z - f.z);
  g.visible = on;
  const up = q - SKY.burst;
  fire.k = on && up > 0 ? 0.5 + 1.5 * Math.exp(-up * 1.5) + 0.35 * clamp((SKY.hold - q) / 2, 0, 1) : 0.42;
  fire.c = on && up > 0 ? '#9db4ff' : '#ffcf94';
  if (!on) return;
  const s = play ? 0 : 4;
  g.position.set(f.x + Math.cos(a) * s, play ? 13.5 : 10.2, f.z - Math.sin(a) * s);
  g.quaternion.copy(cam.quaternion);
  g.scale.setScalar(lift);
  g.updateMatrixWorld();
  dots.material.uniforms.q.value = q;
  dots.material.uniforms.z.value = innerHeight / 720;
  dots.material.uniforms.o.value.copy(g.worldToLocal(new T.Vector3(f.x, 1.2, f.z)));
  paper.material.opacity = 0.93 * smooth(0.75, 1.9, up) * (1 - smooth(SKY.hold - 1.9, SKY.hold - 0.9, q));
  paper.rotation.z = calm ? 0 : Math.sin(t * 0.9) * 0.012;
}
const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
