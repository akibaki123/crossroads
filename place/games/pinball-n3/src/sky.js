// The sky: one shader behind everything. The sun's height IS the player's light; day and night follow it.
import * as THREE from 'three';
export function makeSky() {
  const u = { t: { value: 0 }, asp: { value: 1.78 }, sun: { value: 0.5 }, pos: { value: new THREE.Vector3(0.12, 0.5, 0.1) }, ghost: { value: -1 }, pulse: { value: 0 }, eclipse: { value: 0 }, fire: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 p; void main(){ p = position.xy*.5+.5; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: `
    varying vec2 p; uniform float t, asp, sun, ghost, pulse, eclipse, fire; uniform vec3 pos;
    float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
    float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7)))*43758.5453); }
    float puff(float x, float s, float seed){ float c = floor(x), y = 0.; for (float k=-1.; k<=1.; k++){ float i=c+k; float r=.55+.4*h1(i+seed); float cx=i+.5+.3*(h1(i*1.7+seed)-.5); float d=(x-cx)/r; if (abs(d)<1.) y=max(y, sqrt(1.-d*d)*r*(.6+.8*h1(i*3.1+seed))); } return y*s; }
    void main(){
      vec2 q = vec2(p.x*asp, p.y); vec2 c = vec2(pos.x*asp, pos.y); float d = length(q-c), a = atan(q.y-c.y, q.x-c.x); float R = pos.z;
      vec3 nT = vec3(.02,.02,.09), nB = vec3(.12,.06,.22);                     // night
      vec3 dT = vec3(.42,.10,.30), dB = vec3(1.,.42,.16);                       // low sun
      vec3 hT = vec3(.03,.22,.62), hB = vec3(.30,.70,.86);                      // high sun
      float lo = smoothstep(.0,.26,sun), hi = smoothstep(.34,.8,sun);
      vec3 T = mix(mix(nT,dT,lo), hT, hi), B = mix(mix(nB,dB,lo), hB, hi);
      vec3 col = mix(B, T, smoothstep(.05,1.,p.y));
      float ray = smoothstep(-.1,.1, sin(a*14. + t*.10)); vec3 sc = mix(vec3(1.,.13,.04), mix(vec3(1.,.42,.05), vec3(1.,.78,.20), hi), lo);
      col = mix(col, mix(col, sc, .34), ray*exp(-d*1.0)*(.35+.65*lo));
      col += sc*exp(-d*3.4)*(.22+.35*pulse)*(1.-.6*eclipse);
      vec2 g = floor(q*46.); float st = step(.975, h2(g)); vec2 f = fract(q*46.)-.5-(vec2(h2(g+3.),h2(g+7.))-.5)*.6; col += st*smoothstep(.16,.0,length(f))*(.6+.4*sin(t*2.+h2(g)*40.))*(1.-smoothstep(.1,.5,sun));
      // the disc: flat rings, like cut paper
      float wob = R*(1.+.012*sin(a*18.+t*1.5)+.10*pulse); vec3 disc = mix(sc, vec3(1.,.92,.55), .35);
      float corona = smoothstep(wob*1.42, wob*1.41, d); float teeth = smoothstep(-.06,.06, sin(a*20.+t*.5));
      col = mix(col, sc*1.05, corona*teeth*.85*(1.-eclipse));
      col = mix(col, sc*.9, smoothstep(wob*1.14,wob*1.13,d)*(1.-eclipse));
      col = mix(col, mix(disc*1.25, vec3(.01,.005,.03), eclipse), smoothstep(wob,wob*.985,d));
      col = mix(col, disc*1.5, smoothstep(wob*.72,wob*.70,d)*(1.-eclipse));
      col += eclipse*vec3(1.,.45,.15)*exp(-abs(d-wob)*28.)*1.3;
      col = mix(col, vec3(2.,1.3,.6), fire*smoothstep(wob*1.6, 0., d));
      if (ghost > -.5) { float gd = length(q-vec2(c.x, ghost)); col = mix(col, vec3(1.), .85*smoothstep(.0035,.001,abs(gd-R))*step(.35, fract(a*5.))); }
      // cloud banks, back to front; the sun sinks behind them
      for (float i=0.;i<5.;i++){ float s=.20-.024*i; float x=q.x/s*.8 + t*(.02+.018*i) + i*7.3; float top = .19-.045*i + puff(x, s*.55, i*13.) + .01*sin(t*.3+i*2.);
        vec3 cc = mix(mix(vec3(.05,.03,.16), vec3(1.,.30,.22), lo), vec3(.80,.93,1.), hi); cc = mix(cc, cc*vec3(.45,.42,.78), i*.2);
        float m = smoothstep(top, top-.0025, q.y); float rim = smoothstep(top-.016, top, q.y); cc = mix(cc, mix(cc, sc*1.1, .75), rim*exp(-abs(q.x-c.x)*.9)*lo); cc *= 1.-.25*smoothstep(.0,.2,top-q.y); col = mix(col, cc, m); }
      gl_FragColor = vec4(col, 1.);
    }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mesh.frustumCulled = false; mesh.renderOrder = -100;
  return { mesh, u };
}
