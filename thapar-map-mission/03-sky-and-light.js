/* ---------- sky, sun, moon and time of day ---------- */
const TOD = {
  night: {
    dir: [0.44, 0.62, -0.65],
    sun: '#bccbec',
    si: 2.3,
    sky: ['#02040b', '#0a1122', '#1d2436'],
    hs: '#8596b8',
    hg: '#4a443a',
    hi: 1.05,
    fog: '#121826',
    fd: 0.0036,
    ex: 1.9,
    env: 0.8,
    lamp: 1,
    star: 1,
    cl: '#39435c',
    disc: 0,
  },
  evening: {
    dir: [-0.78, 0.2, -0.42],
    sun: '#ffb070',
    si: 4.6,
    sky: ['#24385f', '#8d7a8c', '#e9a06a'],
    hs: '#a9b4d2',
    hg: '#5c4a3a',
    hi: 1.7,
    fog: '#b08a78',
    fd: 0.0016,
    ex: 1.0,
    env: 0.95,
    lamp: 1,
    star: 0.12,
    cl: '#f0b290',
    disc: 1,
  },
  day: {
    dir: [0.42, 0.72, 0.5],
    sun: '#fff1dc',
    si: 5.6,
    sky: ['#2f68b4', '#76a5d8', '#c9d9e6'],
    hs: '#dfe4e8',
    hg: '#80735c',
    hi: 1.35,
    fog: '#b9cbda',
    fd: 0.0009,
    ex: 0.98,
    env: 0.62,
    lamp: 0,
    star: 0,
    cl: '#ffffff',
    disc: 1,
  },
};
let tod = TOD.night,
  todK = 'night',
  skyM,
  skyS,
  pmg;
const LV = { lamp: 1 };
function makeSky() {
  skyM = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      a: { value: new T.Color() },
      b: { value: new T.Color() },
      c: { value: new T.Color() },
      cl: { value: new T.Color() },
      sc: { value: new T.Color() },
      fc: { value: new T.Color() },
      d: { value: new T.Vector3() },
      t: U.t,
      st: { value: 1 },
      ds: { value: 0 },
      k: { value: 1 },
    },
    vertexShader:
      'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 a,b,c,cl,sc,fc,d;uniform float t,st,ds,k;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float s=0.,w=.5;for(int i=0;i<6;i++){s+=n(p)*w;p=p*2.03+vec2(7.1,3.3);w*=.5;}return s;}
void main(){vec3 r=normalize(v);float y=max(r.y,0.);vec3 s=mix(c,b,smoothstep(0.,.22,y));s=mix(s,a,smoothstep(.12,.75,y));float m=max(dot(r,d),0.);s+=sc*(pow(m,6.)*.10+pow(m,60.)*.16)*mix(.55,1.,ds);
 if(st>.02){vec2 q=vec2(atan(r.z,r.x)*180.,r.y*190.);vec2 g=floor(q),f=fract(q)-.5;float z=h(g);float tw=.75+.25*sin(t*2.+z*90.);s+=vec3(.85,.92,1.)*step(.9925,z)*smoothstep(.22,.0,length(f*vec2(1.,1.)+(.3*(h(g+3.)-.5))))*tw*st*(.35+1.3*h(g+9.))*smoothstep(.02,.25,y);}
 if(ds<.5){float a1=acos(clamp(m,0.,1.));float dk=smoothstep(.0205,.0196,a1);vec3 up=vec3(0.,1.,0.),x=normalize(cross(up,d)),yy=cross(d,x);vec2 p=vec2(dot(r,x),dot(r,yy))/.02;float cr=fb(p*1.6+4.)*.6+fb(p*5.)*.25;s=mix(s,vec3(1.0,.96,.88)*(1.35-.85*smoothstep(.3,.62,cr)),dk);}else{s+=sc*smoothstep(.0125,.0105,acos(clamp(m,0.,1.)))*22.;}
 vec2 p=r.xz/(r.y+.12)*.9+vec2(t*.0025,0.);float f=fb(p*1.5+fb(p*3.)*.35);float cv=smoothstep(.50,.80,f)*smoothstep(.02,.2,r.y);float lit=clamp(.55+.9*(f-fb(p*1.5+d.xz*.16+.05)),0.,1.);vec3 cc=cl*(.42+.7*lit)+sc*pow(m,5.)*.3*(1.-cv*.6);s=mix(s,cc,cv*.82);
 s=mix(fc,s,smoothstep(-.02,.09,r.y));gl_FragColor=vec4(s*k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const g = new T.SphereGeometry(1400, 64, 40);
  const q = new T.Mesh(g, skyM);
  q.frustumCulled = false;
  q.renderOrder = -5;
  sc.add(q);
  sc.userData.sky = q;
  skyS = new T.Scene();
  const q2 = new T.Mesh(new T.SphereGeometry(50, 48, 32), skyM);
  skyS.add(q2);
  pmg = new T.PMREMGenerator(R);
}
function setTime(k) {
  todK = k;
  tod = TOD[k];
  const u = skyM.uniforms,
    o = tod;
  u.a.value.set(o.sky[0]);
  u.b.value.set(o.sky[1]);
  u.c.value.set(o.sky[2]);
  u.cl.value.set(o.cl);
  u.sc.value.set(o.sun);
  u.fc.value.set(o.fog);
  u.d.value.set(...o.dir).normalize();
  u.st.value = o.star;
  u.ds.value = o.disc;
  u.k.value = k === 'day' ? 1.25 : 1;
  hemi.color.set(o.hs);
  hemi.groundColor.set(o.hg);
  hemi.intensity = o.hi;
  moon.color.set(o.sun);
  moon.intensity = o.si;
  sc.fog.color.set(o.fog).multiplyScalar(u.k.value);
  sc.fog.density = o.fd;
  R.toneMappingExposure = o.ex;
  const tm = R.toneMapping;
  R.toneMapping = T.NoToneMapping;
  const rt = pmg.fromScene(skyS, 0, 0.1, 200);
  R.toneMapping = tm;
  sc.environment?.dispose?.();
  sc.environment = rt.texture;
  sc.environmentIntensity = o.env;
  LV.lamp = o.lamp;
  U.sun.value.copy(moon.color).multiplyScalar(o.si);
  U.amb.value.copy(hemi.color).multiplyScalar(o.hi * 0.9);
  U.fogC.value.copy(sc.fog.color);
  U.fogD.value = o.fd;
  U.sd.value.set(...o.dir).normalize();
  if (grade) grade.uniforms.night.value = k === 'night' ? 1 : 0;
}
