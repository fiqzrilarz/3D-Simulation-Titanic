{
const $ = q => document.querySelector(q), V3 = THREE.Vector3, mob = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: false });
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 1.5, 9000); scene.fog = new THREE.FogExp2(0x9fb4bf, .00025);
const ctl = new THREE.OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.dampingFactor = .07; ctl.minDistance = 8; ctl.maxDistance = 900; ctl.zoomSpeed = .8;

// ---------- bahan ----------
const G = { uCut: { value: 0 }, uLight: { value: 1 }, uNight: { value: 0 }, uIn: { value: .3 }, uTime: { value: 0 }, uTip: { value: 200 }, uGlow: { value: 0 }, uDead: { value: 0 } };
const CLIPV = 'uniform mat4 uInv; varying vec3 vS;\n', CLIPF = `uniform float uCut,uHalf; varying vec3 vS;
void clipS(){ if(uCut>.5&&vS.z>.02) discard; if(uHalf!=0.){ float j=-14.+2.4*sin(vS.y*.9+vS.z*.35)+1.5*sin(vS.z*1.4+vS.y*.5)+.8*sin(vS.y*3.1)-(vS.y-4.)*.22; if(uHalf*(vS.x-j)<0.) discard; } }\n`;
function patch(m, U, extra) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, U); s.vertexShader = CLIPV + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=(uInv*modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = CLIPF + 'uniform float uIn;\n' + s.fragmentShader.replace('void main() {', 'void main() { clipS();'); if (extra) extra(s)
  }; m.customProgramCacheKey = () => (extra ? extra.toString() : 'p') + m.type; return m
}
const wood = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); for (let i = 0; i < 64; i++) { const v = 168 + rnd() * 34; x.fillStyle = `rgb(${v + 14},${v - 8},${v - 46})`; x.fillRect(0, i * 8, 512, 8); x.fillStyle = 'rgba(50,35,20,.55)'; x.fillRect(0, i * 8, 512, 1.2); x.fillRect(rnd() * 512, i * 8, 1.6, 8) } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t })();
const nameTex = (l, h) => { const c = document.createElement('canvas'); c.width = 1024; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#e9d9a8'; x.textAlign = 'center'; x.textBaseline = 'middle'; l.forEach((s, i) => { x.font = `600 ${i ? 70 : 104}px "Times New Roman",serif`; const w = [...s].length; [...s].forEach((ch, k) => x.fillText(ch, 512 + (k - (w - 1) / 2) * (i ? 74 : 128), (i + .5) * h / l.length)) }); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t };
const dmgU = DAMAGE.map(d => new THREE.Vector3(...d));
function hullShade(s) {
  s.uniforms.uD = { value: dmgU };
  s.vertexShader = 'attribute vec2 ref; varying vec2 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vR=ref;\n#include <begin_vertex>');
  s.fragmentShader = 'varying vec2 vR; uniform vec3 uD[6]; uniform float uTip,uGlow,uTime,uNight;\n' + s.fragmentShader.replace('#include <color_fragment>', `
    vec3 c = vR.y<.45 ? vec3(.21,.035,.022) : vR.y<9.14 ? vec3(.012,.0125,.015) : vR.y<9.38 ? vec3(.62,.40,.10) : vec3(.80,.77,.70);
    float ap = length((vS.xy-vec2(-122.4,-6.9))/vec2(1.9,3.)); if(ap<1.) discard;
    if(gl_FrontFacing){ float fy=vR.y/1.78, r=floor(fy), w=fwidth(fy)*1.2+.012, l=1.-smoothstep(0.,w,abs(fract(fy)-.5)*-1.+.5);
      float bx=vS.x/9.1+mod(r,2.)*.5, b=1.-smoothstep(0.,fwidth(bx)*1.2+.0025,.5-abs(fract(bx)-.5)); float fade=1.-smoothstep(.05,.35,fwidth(fy));
      float h=fract(sin(floor(bx)*12.9+r*78.2)*43758.5); c*=1.+(h-.5)*.16*fade; c*=1.-.38*max(l,b*.8)*fade; if(vR.y>=.45&&vR.y<9.14) c+=vec3(.01)*max(l,b)*fade; }
    else c=vec3(.34,.31,.27);
    float gl=0.; if(vS.z>0.) for(int i=0;i<6;i++){ vec3 d=uD[i]; float x=vS.x; if(x>d.x&&x<d.y&&x>uTip){ float yy=abs(vR.y-d.z-.28*sin(x*2.1)-.12*sin(x*7.)); float th=.13+.07*sin(x*5.); if(yy<th) c=vec3(0.); gl=max(gl,exp(-yy*3.2)*uGlow*smoothstep(0.,.5,min(x-d.x,d.y-x))); } }
    diffuseColor.rgb=c;`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.75,.07,.02)*gl*(1.+.3*sin(uTime*4.)); if(!gl_FrontFacing) totalEmissiveRadiance+=diffuseColor.rgb*uIn;')
}
const winMat = U => new THREE.ShaderMaterial({ uniforms: Object.assign({}, G, U, THREE.UniformsUtils.clone(THREE.UniformsLib.fog)), fog: true, side: THREE.DoubleSide,
  vertexShader: CLIPV + 'attribute vec2 aw; varying vec2 vU,vA; varying vec3 vN2;\n#include <fog_pars_vertex>\nvoid main(){ vU=uv; vA=aw; vec4 mvPosition=modelViewMatrix*vec4(position,1.); vS=(uInv*modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader: CLIPF + `uniform float uLight,uNight,uTime,uDead; varying vec2 vU,vA;\n#include <common>\n#include <fog_pars_fragment>
  void main(){ clipS(); float r=length(vU), e; if(vA.y<.5){ if(r>1.) discard; e=smoothstep(.72,.8,r);} else { vec2 q=abs(vU); if(vA.y>1.5&&vU.y>.35){ vec2 p=vec2(vU.x,(vU.y-.35)/.65); if(length(p)>1.) discard; } e=max(smoothstep(.8,.86,q.x),smoothstep(.84,.9,q.y)); e=max(e,(1.-smoothstep(.05,.1,q.x))*.8); }
  float on=step(.16,vA.x)*uLight*(vS.y<uDead?0.:1.); float fl=.75+.5*fract(vA.x*17.3); vec3 glass=mix(vec3(.035,.05,.06),vec3(.004,.006,.01),uNight);
  vec3 c=mix(glass,vec3(1.5,.86,.36)*fl,on*mix(.1,1.,uNight)); vec3 fr=vA.y<.5?vec3(.2,.13,.05):vec3(.5,.46,.4); c=mix(c,fr*mix(1.,.10,uNight)+vec3(.12,.06,.02)*on*uNight,e); gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>\n#include <encodings_fragment>\n#include <fog_fragment>\n}` });
const lit = (o, U, x) => patch(new THREE.MeshStandardMaterial(Object.assign({ roughness: .72, metalness: .05, side: THREE.DoubleSide }, o)), U, x);
const glowIn = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uIn;') };

// ---------- kapal ----------
const geo = buildGeometry(); const bowP = new THREE.PlaneGeometry(1, 1, 30, 4), nameGeos = [];
for (const s of [1, -1]) { const g = bowP.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = 122.4 + s * p.getX(i) * 9.6, y = 8.35 + p.getY(i) * 1.35; p.setXYZ(i, x, warp(x, y), s * (hb(x, y) + .05)) } nameGeos.push([g, 0]) }
{ const g = new THREE.PlaneGeometry(1, 1, 40, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = p.getX(i) * 2, y = 8.62 + p.getY(i) * 1.1, x = sternEnd(y) + .02 + 1.5 * s * s; p.setXYZ(i, x - .06, warp(x, y), Math.sign(s) * (hb(x, y) + .05)) } nameGeos.push([g, 1]) }
const nTex = [nameTex(['TITANIC'], 144), nameTex(['TITANIC', 'LIVERPOOL'], 256)];
function assemble(half) {
  const g = new THREE.Group(), U = { uInv: { value: new THREE.Matrix4() }, uHalf: { value: half } }; g.matrixAutoUpdate = false; g.userData.U = U;
  const hm = lit({ roughness: .5 }, U, hullShade), pm = lit({ vertexColors: true }, U), wm = lit({ map: wood, roughness: .85 }, U), im = lit({ vertexColors: true, roughness: .9 }, U, glowIn), lm = patch(new THREE.LineBasicMaterial({ color: 0x3a3a38 }), U);
  const M = (ge, m, sh = 1) => { const o = new THREE.Mesh(ge, m); o.castShadow = o.receiveShadow = !!sh; g.add(o); return o };
  geo.hulls.forEach(h => M(h, hm)); M(geo.parts, pm); M(geo.wood, wm); M(geo.windows, winMat(U), 0); g.userData.inner = M(geo.inner, im, 0); g.add(g.userData.lines = new THREE.LineSegments(geo.lines, lm));
  nameGeos.forEach(([n, k]) => M(n, patch(new THREE.MeshStandardMaterial({ map: nTex[k], transparent: true, roughness: .7, side: k ? THREE.DoubleSide : THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 }), U), 0));
  scene.add(g); return g
}
const full = assemble(0), bowG = assemble(1), sternG = assemble(-1); full.userData.inner.visible = false;
const setM = (g, m) => { g.matrix.copy(m); g.matrixWorldNeedsUpdate = true; g.userData.U.uInv.value.copy(m).invert() };
const dynU = { uInv: { value: new THREE.Matrix4() }, uHalf: { value: 0 }, uCut: { value: 0 } };
const dynMat = lit({ vertexColors: true }, dynU), dynLine = patch(new THREE.LineBasicMaterial({ color: 0x3a3a38 }), dynU);
const funnels = FUN_X.map((x, i) => { const f = funnelGeo(i), g = new THREE.Group(), m = new THREE.Mesh(f.geo, dynMat), l = new THREE.LineSegments(f.lines, dynLine); m.castShadow = m.receiveShadow = true; g.add(m, l); g.matrixAutoUpdate = false; scene.add(g); return { g, x, y: warp(x, DK.boat) + .6, H: f.H, l } });
const props = [[-115.7, -6.7, 6.1, 3.58, 1], [-115.7, -6.7, -6.1, 3.58, -1], [-122.3, -6.9, 0, 2.6, 1]].map(([x, y, z, r, h]) => { const m = new THREE.Mesh(propGeo(r, h), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .55, roughness: .4, side: THREE.DoubleSide })); m.matrixAutoUpdate = false; m.castShadow = true; scene.add(m); return { m, p: new V3(x, y, z), h } });
const bg = [boatGeo(9.14, 2.77, 1.35), boatGeo(7.67, 2.18, 1.1), boatGeo(8.4, 2.4, .8, true)], boatMat = lit({ vertexColors: true }, dynU);
const boats = BOATS.map(([n, x, s, t], i) => { const k = n < 'A' ? (n == '1' || n == '2' ? 1 : 0) : 2, m = new THREE.Mesh(bg[k], boatMat); m.castShadow = true; m.matrixAutoUpdate = false; scene.add(m); const y = k < 2 ? DK.boat + 2 : n < 'C' && n > '9' ? DK.boat + 3.6 : DK.boat + .9, z = k < 2 ? 12.4 : n == 'A' || n == 'B' ? 3.6 : 10.8; return { n, m, s, t, k, far: 90 + rnd() * 130, dr: (rnd() - .5) * 90, yaw: (rnd() - .5) * 1.6, l: new V3(x, warp(x, y), z * s) } });

// air dalam petak (keratan)
const comps = COMP.map((n, i) => {
  const x1 = i ? BK[i - 1] : 140, x0 = i == 9 ? -13 : i < 15 ? BK[i] : -140, P = [], I = [], N = 26; for (let j = 0; j <= N; j++) { const y = lerp(-T + .1, 17, j / N); for (const x of [Math.max(x0, sternEnd(y)), Math.min(x1, bowEnd(y))]) P.push(x, warp(x, y), -.06) } for (let j = 0; j < N; j++) { const a = j * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uL: { value: -99 }, uTime: G.uTime }, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'uniform float uL,uTime; varying vec3 w; void main(){ float d=uL+.08*sin(w.x*1.3+uTime*2.)-w.y; if(d<0.) discard; gl_FragColor=vec4(mix(vec3(.62,.86,.92),vec3(.03,.30,.44),smoothstep(0.,.35,d)),.78); }' });
  const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.renderOrder = 5; scene.add(o); return { o, m, xc: (Math.max(x0, -128) + Math.min(x1, 130)) / 2, x0, x1, n, f: curve(FLOOD[i]) }
});

// ---------- ais, langit, laut ----------
const berg = new THREE.Mesh(bergGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, flatShading: true, emissive: 0x16323d, emissiveIntensity: .25 })); berg.castShadow = false; scene.add(berg);
const skyU = { uNight: G.uNight, uUnder: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p; }', fragmentShader: `uniform float uNight,uUnder; varying vec3 d;
#include <common>
float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
void main(){ vec3 n=normalize(d); float y=max(n.y,0.); vec3 day=mix(vec3(.72,.71,.65),vec3(.13,.31,.47),pow(y,.45)); day+=vec3(.5,.32,.12)*pow(max(dot(n,normalize(vec3(.55,.42,.72))),0.),24.)*.5;
 vec3 ng=mix(vec3(.030,.052,.070),vec3(.0035,.006,.014),pow(y,.38)); vec3 q=n*190.,c=floor(q); float s=h3(c); vec3 o=fract(q)-.5; float st=step(.988,s)*smoothstep(.34,.0,length(o))*(.25+3.*pow(h3(c+7.),7.)); float mw=exp(-pow(dot(n,normalize(vec3(.3,.55,-.78)))*3.,2.)); st+=step(.95,h3(floor(n*330.)))*smoothstep(.45,.1,length(fract(n*330.)-.5))*mw*.22; ng+=vec3(.9,.95,1.)*st*smoothstep(.0,.12,n.y)+vec3(.010,.013,.018)*mw*y;
 vec3 c3=mix(day,ng,uNight); vec3 u=mix(mix(vec3(.02,.16,.21),vec3(.10,.38,.44),n.y*.5+.5),mix(vec3(.004,.030,.045),vec3(.012,.075,.095),n.y*.5+.5),uNight); gl_FragColor=vec4(mix(c3,u,uUnder),1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}` })); sky.renderOrder = -10; scene.add(sky);
const waveTex = (() => { const n = 256, h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), W = []; for (let k = 0; k < 46; k++) { const a = rnd() * 6.283, f = 2 + Math.pow(rnd(), 1.6) * 24; W.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), rnd() * 6.283, 1 / (f + 1)]) } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const w of W) v += Math.sin((w[0] * x + w[1] * y) / n * 6.28318 + w[2]) * w[3]; h[y * n + x] = v } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = h[y * n + (x + 1) % n] - h[i], dy = h[((y + 1) % n) * n + x] - h[i], q = new V3(-dx * 3, -dy * 3, 1).normalize(); d[i * 4] = q.x * 127 + 128; d[i * 4 + 1] = q.y * 127 + 128; d[i * 4 + 2] = q.z * 127 + 128; d[i * 4 + 3] = 255 } const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t })();
const sea = new THREE.Water(new THREE.PlaneGeometry(12000, 12000), { textureWidth: mob ? 512 : 1024, textureHeight: mob ? 512 : 1024, waterNormals: waveTex, fog: true, clipBias: .02, side: THREE.DoubleSide });
sea.rotation.x = -Math.PI / 2; scene.add(sea); const reflect = sea.onBeforeRender; const SU = sea.material.uniforms;
Object.assign(SU, { uNight: G.uNight, uCut: G.uCut, uOff: { value: new THREE.Vector2() }, uYaw: { value: 0 }, uSpd: { value: 0 }, uRef: { value: 1 }, uT: G.uTime, uBase: { value: new THREE.Vector3() } });
sea.material.transparent = true; sea.material.fragmentShader = `uniform sampler2D mirrorSampler,normalSampler; uniform vec3 eye; uniform float uNight,uCut,uYaw,uSpd,uRef,uT; uniform vec2 uOff; varying vec4 mirrorCoord; varying vec4 worldPosition;
#include <common>
#include <fog_pars_fragment>
vec3 nz(vec2 u){ return texture2D(normalSampler,u).xyz*2.-1.; }
float hv(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hv(i),hv(i+vec2(1,0)),f.x),mix(hv(i+vec2(0,1)),hv(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 w=worldPosition.xyz; if(uCut>.5&&(w.z>0.||(abs(w.x)<134.&&w.z>-14.*(1.-pow(abs(w.x)/134.,4.))))) discard;
 float cs=cos(uYaw),sn=sin(uYaw); vec2 g=uOff+vec2(w.x*cs+w.z*sn,-w.x*sn+w.z*cs);
 vec3 a=nz(g/38.+uT*vec2(.006,.004))+nz(g/13.7-uT*vec2(.007,.011))*.8+nz(g/101.+uT*.003)*1.1; float amp=mix(.22,.13,uNight); vec3 n=normalize(vec3(a.x*amp,2.7,a.y*amp));
 vec3 e=eye-w; float dist=length(e); e/=dist; float up=step(0.,eye.y); float cth=abs(dot(e,n)); float fr=.03+.97*pow(1.-cth,5.); fr=min(fr*1.15,.93);
 vec2 df=n.xz*(.02+4./max(dist,30.))*1.3; vec3 rf=texture2D(mirrorSampler,mirrorCoord.xy/mirrorCoord.w+df).rgb; vec3 skyc=mix(vec3(.42,.47,.47),vec3(.012,.021,.030),uNight); rf=mix(skyc,rf,uRef);
 vec3 deep=mix(vec3(.010,.075,.095),vec3(.0015,.007,.011),uNight); vec3 c=mix(deep,rf,fr);
 vec3 L=normalize(vec3(.55,.42,.72)); c+=vec3(1.,.85,.6)*pow(max(dot(reflect(-e,n),L),0.),260.)*1.6*(1.-uNight);
 float hw=14.*pow(max(0.,1.-pow(clamp((w.x+134.)/268.*2.-1.,-1.,1.)*sign(w.x+.01),3.2)),.8)*step(abs(w.x),134.); float s=abs(w.z)-hw, F=0.; float t=ns(g*.55)*.6+ns(g*1.9)*.4;
 if(uSpd>.01){ float b=max(0.,134.-w.x); F=exp(-max(s,0.)/(.8+b*.035))*step(-1.5,s)*smoothstep(280.,20.,b)*step(-150.,w.x); float wk=smoothstep(8.+max(0.,-w.x-134.)*.035,0.,abs(w.z))*step(w.x,-130.)*exp((w.x+130.)/420.); float arm=abs(abs(w.z)-(b*.30+2.)); F=max(F,max(wk,exp(-arm*arm*.12)*exp(-b/150.)*step(0.,133.-w.x)*.55)); F*=smoothstep(.30,.75,t+F*.28)*uSpd; }
 c=mix(c,mix(vec3(.75,.8,.8),vec3(.09,.12,.14),uNight),clamp(F,0.,.85)); float al=up>.5?mix(.90,1.,smoothstep(40.,400.,dist)):.55; if(up<.5) c=mix(vec3(.10,.35,.40),vec3(.01,.06,.08),uNight)*(1.+a.x*.4);
 gl_FragColor=vec4(c,al);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 #include <fog_fragment>
}`;
sea.onBeforeRender = function () { if (SU.uRef.value > .5 && cam.position.y > 0) reflect.apply(this, arguments); else SU.eye.value.setFromMatrixPosition(cam.matrixWorld) };
// tirai laut di belakang keratan
const deepM = new THREE.Mesh(new THREE.PlaneGeometry(6000, 900), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { uNight: G.uNight }, vertexShader: 'varying float y; void main(){ vec4 p=modelMatrix*vec4(position,1.); y=p.y; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'uniform float uNight; varying float y; void main(){ gl_FragColor=vec4(mix(mix(vec3(.34,.60,.64),vec3(.03,.16,.22),smoothstep(0.,-70.,y)),mix(vec3(.05,.17,.21),vec3(.008,.035,.05),smoothstep(0.,-70.,y)),uNight),1.); }' })); deepM.position.set(0, -450, -40); deepM.renderOrder = -5; scene.add(deepM);

const hemi = new THREE.HemisphereLight(0xcfe0ea, 0x59594f, .75), sun = new THREE.DirectionalLight(0xffe6c0, 2.3), fill = new THREE.DirectionalLight(0x9fc0d8, .4); sun.position.set(165, 130, 215); fill.position.set(-120, 50, -160); scene.add(hemi, sun, fill);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 90, bottom: -60, near: 20, far: 600 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12;
const uw = new THREE.PointLight(0xbfe9f2, 0, 160, 1.4); scene.add(uw);

// ---------- zarah ----------
const NP = 420, pt = { p: new Float32Array(NP * 3), v: new Float32Array(NP * 3), a: new Float32Array(NP * 4), life: new Float32Array(NP), i: 0 }; const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pt.p, 3)); pg.setAttribute('d', new THREE.BufferAttribute(pt.a, 4));
const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 800 }, uNight: G.uNight }, vertexShader: 'attribute vec4 d; varying vec4 vD; uniform float uH; void main(){ vD=d; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(d.x*uH/-m.z,0.,260.); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec4 vD; uniform float uNight; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.||vD.y<=0.) discard; vec3 c=vD.z<.5?mix(vec3(.13),vec3(.05,.052,.055),uNight):vD.z<1.5?mix(vec3(.95),vec3(.34,.38,.42),uNight):vD.z<2.5?vec3(1.,.93,.78)*1.2:vec3(.80,.90,.95); float s=vD.z>1.5?smoothstep(1.,.4,r):pow(1.-r,1.5); gl_FragColor=vec4(c,vD.y*s); }' })); pts.frustumCulled = false; scene.add(pts);
function emit(x, y, z, vx, vy, vz, size, al, kind, life) { const i = pt.i = (pt.i + 1) % NP; pt.p.set([x, y, z], i * 3); pt.v.set([vx, vy, vz], i * 3); pt.a.set([size, al, kind, al], i * 4); pt.life[i] = life }
const R = Math.random;

// ---------- lintasan pelanggaran (rangka kapal) ----------
const path = (() => {
  const dt = .1, t0 = -75, n = 9800, psi = curve([[-75, 0], [-37, 0], [-28, 2.2], [-15, 10], [0, 22.5], [5, 24.6], [14, 25.2], [40, 20], [100, 10], [200, 6], [400, 5]].map(([a, b]) => [a, b * Math.PI / 180])), V = 11.2, tc = 8;
  const L = t => { const x = 127 - 9.4 * t; return [x, hb(x, -5) + .1] }, F = p => [Math.cos(p), -Math.sin(p)], Rr = p => [Math.sin(p), Math.cos(p)];
  const at = t => { const q = L(t), f = F(psi(t)), r = Rr(psi(t)); return [-(f[0] * q[0] + r[0] * q[1]), -(f[1] * q[0] + r[1] * q[1])] };
  const P = new Array(n), i0 = Math.round(-t0 / dt), velAt = t => { const a = at(t), b = at(t + .05), v = [(b[0] - a[0]) / .05, (b[1] - a[1]) / .05], f = F(psi(t)), r = Rr(psi(t)); return [v[0] * f[0] + v[1] * f[1], v[0] * r[0] + v[1] * r[1]] };
  const v0 = velAt(0), v1 = velAt(tc); const vel = [];
  for (let i = i0; i <= i0 + tc / dt; i++) P[i] = at(t0 + i * dt);
  for (let i = i0 - 1; i >= 0; i--) { const t = t0 + i * dt, k = Math.exp(t / 5), u = lerp(V + .4, v0[0], k), w = v0[1] * k, f = F(psi(t)), r = Rr(psi(t)), q = P[i + 1]; P[i] = [q[0] - (f[0] * u + r[0] * w) * dt, q[1] - (f[1] * u + r[1] * w) * dt] }
  for (let i = i0 + tc / dt + 1; i < n; i++) { const t = t0 + i * dt, s = t - tc, u = v1[0] * (1 - sstep(0, 260, s)), w = v1[1] * Math.exp(-s / 5), f = F(psi(t)), r = Rr(psi(t)), q = P[i - 1]; P[i] = [q[0] + (f[0] * u + r[0] * w) * dt, q[1] + (f[1] * u + r[1] * w) * dt] }
  return { get(t) { const k = clamp((t - t0) / dt, 0, n - 2), i = k | 0, p = [lerp(P[i][0], P[i + 1][0], k - i), lerp(P[i][1], P[i + 1][1], k - i)], a = psi(t), f = F(a), r = Rr(a); return { P: p, psi: a, L: [-(p[0] * f[0] + p[1] * f[1]), -(p[0] * r[0] + p[1] * r[1])], spd: t < 0 ? 1 : 1 - sstep(8, 268, t) } }, psi0: psi(2) }
})();

// ---------- keadaan kapal mengikut masa ----------
const trimC = curve([[0, -.2], [10, .55], [15, .8], [30, 1.8], [45, 2.6], [75, 3.2], [100, 4], [130, 5.5], [145, 7.2], [155, 10], [157, 16]]), listC = curve([[0, 0], [2, 1.5], [10, 5], [30, 4.2], [85, 2], [100, 0], [130, -10], [145, -15], [155, -13], [157, -10]]);
const sTh = curve([[0, 16], [12, 9], [28, 3], [45, 6], [70, 22], [95, 50], [115, 72], [180, 84]]), sP = curve([[0, -66], [28, -72], [70, -94], [115, -116], [150, -127], [178, -141], [200, -170]]), sX = curve([[0, -66], [60, -76], [200, -84]]), sLi = curve([[0, -10], [28, -6], [70, -14], [115, -4], [180, 0]]), sYw = curve([[0, 0], [60, 0], [130, 45], [180, 70]]);
const D2 = Math.PI / 180, TB = 9420, mt = new THREE.Matrix4(), mk = (P, L, th, li, yaw) => new THREE.Matrix4().makeTranslation(P[0], P[1], P[2] || 0).multiply(mt.makeRotationY((yaw || 0) * D2)).multiply(new THREE.Matrix4().makeRotationZ(-th * D2)).multiply(new THREE.Matrix4().makeRotationX(li * D2)).multiply(new THREE.Matrix4().makeTranslation(-L[0], -(L[1] || 0), 0));
function pose(t) { // t saat
  const m = Math.max(0, t / 60), s = t - TB; if (s < 0) { const th = trimC(m), li = listC(m); return { full: mk([-66, 0], [-66], th, li), th, li } }
  const A = new V3(-14, 0, 0).applyMatrix4(mk([-66, 0], [-66], 16, -10)), k = sstep(0, 55, s);
  return { bow: mk([A.x + .008 * s * s, A.y - .032 * s * s], [-14], 16 + 20 * k, -10 + 6 * k), stern: mk([sX(s), 0], [sP(s)], sTh(s), sLi(s), sYw(s)), th: sTh(s), li: sLi(s) }
}

// ---------- keadaan aplikasi ----------
const st = { mode: 'explore', night: false, cut: false, sea: true, label: true, t: -60, play: false, speed: 'auto', cam: 'auto', part: 'all' };
try { const o = window.claude?.hot?.data; if (o && o.mode) Object.assign(st, o, { play: false }) } catch (e) { } window.claude?.hot?.snapshot?.(() => ({ ...st }));
const T0 = -60, T1 = 9640, W2T = u => u < .24 ? lerp(-60, 60, u / .24) : u < .76 ? lerp(60, 9240, (u - .24) / .52) : lerp(9240, T1, (u - .76) / .24), T2W = t => t < 60 ? (t + 60) / 120 * .24 : t < 9240 ? .24 + (t - 60) / 9180 * .52 : .76 + (t - 9240) / 400 * .24;
let Q = 0, fly = null, night = 0, lastCam = '', dirty = true;
const asp = () => Math.max(1, Math.pow(1.55 / cam.aspect, .85));
function goto(v, ms = 1500) { const [a, b] = v, B = new V3(...b), A = new V3(...a), d = A.clone().sub(B); if (d.length() > 60) d.multiplyScalar(asp()); else d.multiplyScalar(Math.min(1.5, asp())); A.copy(B).add(d); if (ms && !calm) fly = { a: cam.position.clone(), b: A, c: ctl.target.clone(), d: B, t: 0, ms }; else { cam.position.copy(A); ctl.target.copy(B); fly = null } }
ctl.addEventListener('start', () => { fly = null; if (st.mode == 'sim' && st.cam == 'auto') { st.cam = 'free'; ui() } });
function autoCam(t) { // kamera sinematik
  if (t < -21) return ['a', [-215 + (t + 60) * .9, 52, -92], [150, 4, 14]]; if (t < -1.5) return ['b', [178, 21, -46], [112, 9, 9]]; if (t < 10) return ['c', [158 - Math.max(0, t) * 7, -11, 25 + Math.max(0, t) * .6], [112 - Math.max(0, t) * 8, -5, 6]]; if (t < 26) return ['d', [30, 48, -44], [88 - (t - 10) * 8, 8, 24]]; if (t < 75) return ['e', [-40, 58, -120], [-120, 6, 30]];
  const m = t / 60; if (m < 58) return ['f', [165 - m * .4, 34, 205], [8, 8, 0]]; if (m < 112) return ['g', [92 - (m - 58) * 1.3, 21, 104], [6 - (m - 58) * .55, 12, 8]]; if (m < 140) return ['h', [212, 27, -128], [45, 9, 0]]; if (m < 154) return ['i', [170, 30, 175], [22, 10, 0]]; if (t < TB - 25) return ['j', [70, 26, 235], [-14, 14, 0]]; return ['k', [-10, 24, 225], [-62, 16, 0]]
}
const CAMS = { bridge: [[69.5, 24.5, 3], [140, 13, 6]], under: [[152, -13, 34], [100, -5, 4]], side: [[0, 24, 290], [0, 8, 0]], stern: [[-215, 34, 95], [-60, 12, 0]], cut: [[18, 8, 235], [4, 2, 0]] };

const evIdx = m => { let i = 0; while (i < EVENTS.length - 1 && m >= EVENTS[i + 1][0] - 1e-6) i++; return i };
const clock = t => { const s = ((23 * 3600 + 40 * 60 + Math.floor(t)) % 86400 + 86400) % 86400; return [s / 3600 | 0, s / 60 % 60 | 0, s % 60].map(v => String(v).padStart(2, '0')).join(':') };

// ---------- roket ----------
const RK = [67, 73, 79, 86, 94, 103, 113, 132].map(m => m * 60); const flare = new THREE.PointLight(0xfff0d0, 0, 900, 1); scene.add(flare); let rocket = null;

// ---------- kemas kini ----------
let prevT = st.t, spin = 0, roll = 0;
function update(dt) {
  const sim = st.mode == 'sim', t = sim ? st.t : -600; night += ((sim || st.night ? 1 : 0) - night) * Math.min(1, dt * (calm ? 99 : 3)); if (Math.abs(night - (sim || st.night ? 1 : 0)) < .003) night = sim || st.night ? 1 : 0;
  const N = night, cut = st.cut, under = cam.position.y < 0 && !cut && (sim || st.sea); G.uNight.value = N; G.uCut.value = cut ? 1 : 0; G.uTime.value += dt; G.uGlow.value = sim && t > 0 && t < 1200 ? (cut ? 0 : 1) : 0;
  G.uIn.value = lerp(.10, .42, N); hemi.intensity = lerp(.75, .5, N) + (under ? 1.1 : 0); hemi.color.setHex(N > .5 ? 0x8fb2c8 : 0xcfe0ea); hemi.groundColor.setHex(N > .5 ? 0x1a2a33 : 0x59594f); sun.intensity = cut ? lerp(1.1, .42, N) : lerp(2.2, .42, N); sun.color.setHex(N > .5 ? 0xa9c8e0 : 0xffe6c0); fill.intensity = lerp(.4, .3, N); uw.intensity = under ? 1.5 : 0; uw.position.copy(cam.position); renderer.toneMappingExposure = lerp(.92, 1.25, N);
  skyU.uUnder.value = under ? 1 : 0; scene.fog.color.setHex(under ? (N > .5 ? 0x0a3440 : 0x3f8c96) : (N > .5 ? 0x0c151c : 0xaeb4b0)); scene.fog.density = under ? .0085 : cut ? 0 : lerp(.00022, .00032, N); const cs = N < .5 && !cut; if (sun.castShadow != cs) { sun.castShadow = cs; dirty = true }
  // kapal
  const P = sim ? pose(t) : { full: new THREE.Matrix4(), th: 0, li: 0 }, broke = !!P.bow; full.visible = !broke; bowG.visible = sternG.visible = broke; if (broke) { setM(bowG, P.bow); setM(sternG, P.stern) } else setM(full, P.full); full.userData.inner.visible = cut; const mB = P.bow || P.full, mS = P.stern || P.full; dynU.uInv.value.copy(mS).invert(); G.uDead.value = -99;
  for (const g of [full, bowG, sternG]) g.userData.lines.material.color.setHex(N > .5 ? 0x323c41 : 0x33332f); dynLine.color.setHex(N > .5 ? 0x323c41 : 0x33332f);
  let li = 1; if (sim) { if (t > 9000) li = lerp(1, .55, sstep(9000, 9400, t)); if (t > TB - 14) li *= Math.sin(t * 9) + Math.sin(t * 23.7) > -.2 ? 1 : .15; if (t > TB) li = 0 } G.uLight.value = li;
  const fT = [9330, TB - 12, TB + 3, TB + 24], fA = [1, 1, -1, 1];
  funnels.forEach((f, i) => { const s = sim ? t - fT[i] : -1, m = (i < 2 ? mB : mS).clone().multiply(mt.makeTranslation(f.x, f.y, 0)); if (s > 0) { const a = Math.min(1.9, .028 * s * s); m.multiply(mt.makeRotationX(a * fA[i])); if (a > 1.5) m.premultiply(mt.makeTranslation(0, -Math.pow(s - 7.3, 1.6) * .8, 0)) } m.multiply(mt.makeRotationZ(9.46 * D2)); f.g.matrix.copy(m); f.g.matrixWorldNeedsUpdate = true; f.l.visible = s <= 0; f.g.visible = s < 60 });
  const run = sim ? (t < 0 ? 1 : 1 - sstep(8, 40, t)) : .12; spin += dt * run * 7 * (sim && st.play ? 1 : sim ? 0 : 1); props.forEach(p => { p.m.matrix.copy(mS).multiply(mt.makeTranslation(p.p.x, p.p.y, p.p.z)).multiply(new THREE.Matrix4().makeRotationX(spin * p.h)); p.m.matrixWorldNeedsUpdate = true; p.m.visible = !(cut && p.p.z > 0) });
  // bot
  let away = 0; const mm = t / 60, v = new V3(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new V3(1, 1, 1);
  boats.forEach(b => { const s = mm - b.t, M = b.l.x > -14 ? mB : mS, float = b.n == 'A' || b.n == 'B'; if (!sim || s < 0) { b.m.matrix.copy(M).multiply(mt.makeTranslation(b.l.x, b.l.y, b.l.z)); b.m.visible = !(cut && b.s > 0) } else { away++; const h = v.copy(b.l).applyMatrix4(b.t < 157 ? pose(Math.min(t, (b.t + 5.5) * 60)).full : P.bow), y0 = h.y, k = float ? 1 : clamp(s / 5.5, 0, 1), o = Math.max(0, s - (float ? 0 : 5.5)), w = Math.sin(G.uTime.value * .9 + b.l.x) * .06, fr = 1 - Math.exp(-o / 14), z = b.s * (16.8 + (float ? 6 : 0) + b.far * fr); b.m.matrix.compose(new V3(b.l.x + b.dr * fr - (float ? 8 : 0), lerp(y0, .55, k) + w * k, z), q.setFromEuler(e.set(w, b.yaw * fr, 0)), one); b.m.visible = !(cut && z > 0) } b.m.matrixWorldNeedsUpdate = true });
  dynU.uInv.value.identity(); // klip bot & corong guna koordinat dunia
  // petak
  comps.forEach((c, i) => { const M = i < 10 ? mB : mS; c.o.visible = cut && sim && t > 0; c.o.matrix.copy(M); c.o.matrixWorldNeedsUpdate = true; if (sim) { const h = c.f(Math.max(0, mm)); c.h = h; c.m.uniforms.uL.value = h < .3 ? -999 : Math.min(-.02, v.set(c.xc, h - T, 0).applyMatrix4(M).y) } });
  // ais & laut
  const k = path.get(clamp(sim ? t : -75, -75, 900)); berg.visible = sim && t < 700 && !(cut); berg.position.set(k.L[0], 0, k.L[1]); berg.rotation.y = -(k.psi - path.psi0); sky.rotation.y = -k.psi; sky.position.copy(cam.position); SU.uOff.value.set(k.P[0] % 3838, k.P[1] % 3838); SU.uYaw.value = k.psi; SU.uSpd.value = sim ? k.spd : 0; G.uTip.value = sim ? (t < 0 ? 200 : t > 9 ? -200 : k.L[0]) : 200;
  sea.visible = sim || st.sea; SU.uRef.value = st.sea && !cut && Q < 2 ? 1 : 0; deepM.visible = cut && (sim || st.sea);
  // zarah
  const live = dt > 0 && (st.play || !sim) && !calm; roll += dt;
  if (live && roll > .07) { roll = 0; const w = sim ? k.spd * 9 : 2; if (!cut) { if (t < 300) for (const f of funnels.slice(0, 3)) { const c = v.set(-.5, f.H, 0).applyMatrix4(f.g.matrix); if (R() < .6) emit(c.x, c.y + 1, (R() - .5) * 3, -w - R() * 3, 3 + R() * 2, (R() - .5) * 1.2, 7 + R() * 5, .16, 0, 7) } else if (t < 3600) for (const f of funnels.slice(0, 3)) { const c = v.set(4.3, f.H + 1, 0).applyMatrix4(f.g.matrix); emit(c.x, c.y, c.z, (R() - .5) * 2, 9 + R() * 4, (R() - .5) * 2, 3 + R() * 4, .3, 1, 3) }
    if (sim && t > 0 && t < 9) for (let i = 0; i < 9; i++) { const x = k.L[0] + 6 - R() * 26, z = hb(clamp(x, -120, 130), 6) + 1; emit(x, 6 + R() * 14, z, (R() - .8) * 7, R() * 3, -R() * 7 + 1, .5 + R() * 1.1, 1, 3, 3); emit(x, -2 - R() * 5, hb(clamp(x, -120, 130), -5) + .6, (R() - .8) * 6, R() * 3, R() * 3, .4 + R() * .9, .9, 3, 2.4) } }
    if (sim && t > TB - 90 && t < T1 - 40) for (let i = 0; i < 5; i++) { const s = t - TB, x = s < 0 ? lerp(80, 40, (s + 90) / 90) + (R() - .5) * 20 : lerp(-14, -70, clamp(s / 90, 0, 1)) + (R() - .5) * 30; emit(x, .5, (R() - .5) * 34, (R() - .5) * 2, 1 + R() * 5, (R() - .5) * 3, 3 + R() * 6, .22, 1, 2.2) } }
  for (let i = 0; i < NP; i++) if (pt.life[i] > 0) { pt.life[i] -= dt; const kd = pt.a[i * 4 + 2], j = i * 3; if (kd == 3) pt.v[j + 1] -= (pt.p[j + 1] > 0 ? 9.8 : -1) * dt; pt.p[j] += pt.v[j] * dt; pt.p[j + 1] += pt.v[j + 1] * dt; pt.p[j + 2] += pt.v[j + 2] * dt; if (kd < 2) pt.a[i * 4] += dt * (kd ? 3 : 2.2); pt.a[i * 4 + 1] = pt.life[i] <= 0 ? 0 : pt.a[i * 4 + 3] * Math.min(1, pt.life[i]) }
  if (sim && st.play && !cut) for (const r of RK) if (prevT < r && t >= r) rocket = { s: 0 };
  if (rocket) { rocket.s += dt; const s = rocket.s, y = 28 + 85 * Math.min(s, 2) - 12 * Math.min(s, 2) ** 2; if (s < 2) emit(72, y, 14, 0, 0, 0, 1.6, .9, 2, .5); else if (!rocket.b) { rocket.b = 1; for (let i = 0; i < 60; i++) { const a = R() * 6.28, b = Math.acos(2 * R() - 1), r = 12 + R() * 9; emit(72, y, 14, Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r, 2.4, 1, 2, 2 + R()) } } flare.position.set(72, y, 14); flare.intensity = s < 2 ? .6 : Math.max(0, 5 * (1 - (s - 2) / 2.5)); if (s > 4.6) rocket = null } else flare.intensity = 0;
  pg.attributes.position.needsUpdate = pg.attributes.d.needsUpdate = true; prevT = t; return { P, away, k, mB, mS }
}

// ---------- rajah petak 2D ----------
const cv = $('#dia'), cx = cv.getContext('2d'); const prof = []; for (let y = -T; y <= 9.3; y += .8) prof.push([bowEnd(y), y]); for (let x = 130; x > -130; x -= 10) prof.push([x, warp(x, x > 96 || x < -102 ? DK.B : x < 79 && x > -76 ? DK.boat : DK.C)]); for (let y = 12; y >= -T; y -= .8) prof.push([sternEnd(y), y]);
function dia(r) {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio); if (!w) return; if (cv.width != (w * d | 0)) { cv.width = w * d; cv.height = h * d } cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h); const s = Math.min(w / 292, h / 88), Y = h * .5; cx.fillStyle = '#17414c'; cx.fillRect(0, Y, w, h);
  const draw = (M, a, b) => { const e = M.elements; cx.save(); cx.beginPath(); const f = (x, y) => [w / 2 + (e[0] * x + e[4] * y + e[12]) * s, Y - (e[1] * x + e[5] * y + e[13]) * s]; const box = [[a, -30], [b, -30], [b, 60], [a, 60]]; box.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](...f(...p))); cx.clip(); cx.beginPath(); prof.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](...f(...p))); cx.closePath(); cx.fillStyle = '#0d0f11'; cx.fill(); cx.save(); cx.clip(); comps.forEach((c, i) => { const L = c.m.uniforms.uL.value; if (L < -900 || (c.x1 <= a && a > -100) || c.x0 >= b) return; cx.save(); cx.beginPath(); [[Math.max(c.x0, a), -12], [Math.min(c.x1, b), -12], [Math.min(c.x1, b), 20], [Math.max(c.x0, a), 20]].forEach((p, j) => cx[j ? 'lineTo' : 'moveTo'](...f(...p))); cx.clip(); cx.fillStyle = i < 6 ? '#58b4c6' : '#3f94a8'; cx.fillRect(0, Y - L * s, w, 400); cx.restore() }); cx.strokeStyle = '#d0402f'; cx.lineWidth = 1.2; BK.forEach((x, i) => { if (x < a || x > b) return; cx.beginPath(); cx.moveTo(...f(x, -T)); cx.lineTo(...f(x, (i < 2 || i > 8) ? DK.D : DK.E)); cx.stroke() }); cx.restore(); cx.beginPath(); prof.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](...f(...p))); cx.closePath(); cx.strokeStyle = '#e9e1cf'; cx.lineWidth = 1.1; cx.stroke(); FUN_X.forEach((x, i) => { if (x < a || x > b || st.t > [9330, TB - 12, TB + 3, TB + 24][i]) return; cx.beginPath(); cx.lineWidth = 7.4 * s; cx.strokeStyle = '#c98a48'; cx.moveTo(...f(x, 18)); cx.lineTo(...f(x - 3.5, 39)); cx.stroke() }); cx.restore() };
  if (r.P.full) draw(r.P.full, -150, 150); else { draw(r.P.bow, -14, 150); draw(r.P.stern, -150, -14) } cx.strokeStyle = '#7fc4d2'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(0, Y); cx.lineTo(w, Y); cx.stroke()
}

// ---------- antara muka ----------
$('#parts').innerHTML = PARTS.map(p => `<button data-p="${p.id}">${p.n}</button>`).join('');
$('#tags').innerHTML = PARTS.filter(p => p.p).map(p => `<button class="tag" data-p="${p.id}">${p.n}</button>`).join('') + COMP.map((n, i) => `<span class="ctag" data-c="${i}">${n}</span>`).join('');
$('#ticks').innerHTML = EVENTS.map(e => `<i style="left:${T2W(e[0] * 60) * 100}%"></i>`).join('');
const maxD = 269.1; $('#dims').innerHTML = DIMS.map(d => `<li><span>${d[0]}</span><b>${d[1]}</b><em style="width:${d[2] / maxD * 100}%"></em></li>`).join('');
$('#refs').innerHTML = REFS.map(r => `<li><a href="${r[1]}" target="_blank" rel="noopener">${r[0]}</a><p>${r[2]}</p></li>`).join('');
const tags = [...document.querySelectorAll('.tag')].map(e => ({ e, p: PARTS.find(p => p.id == e.dataset.p) })), ctags = [...document.querySelectorAll('.ctag')];
function pick(id, move = true) { const p = PARTS.find(q => q.id == id); st.part = id; st.cut = !!p.cut; if (p.dry) st.sea = false; else if (!p.cut) st.sea = true; if (move) goto(VIEWS[id]); ui() }
function setMode(m) { st.mode = m; document.body.dataset.mode = m; fly = null; if (m == 'sim') { st.cut = false; st.cam = 'auto'; st.sea = true; lastCam = ''; if (st.t >= T1) st.t = T0; st.play = true } else { st.play = false; pt.life.fill(0); pt.a.fill(0); rocket = null; pick(st.part) } $('#refsheet').hidden = true; dirty = true; ui() }
function ui() {
  document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m == st.mode)); document.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p == st.part)); document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v == st.cam || (b.dataset.v == 'cut' && st.cut)));
  for (const k of ['night', 'cut', 'sea', 'label']) $('#t-' + k).setAttribute('aria-pressed', st[k]); const p = PARTS.find(q => q.id == st.part); $('#ph').textContent = p.h; $('#pt').textContent = p.t; $('#play').textContent = st.play ? 'Jeda' : st.t >= T1 ? 'Ulang' : 'Main'; $('#speed').value = st.speed; $('#seek').value = T2W(st.t) * 1000;
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.m) setMode(d.m); if (d.p) { pick(d.p); b.classList.contains('tag') || b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }) } if (d.v) { st.cam = d.v; st.cut = d.v == 'cut'; lastCam = ''; if (CAMS[d.v]) goto(CAMS[d.v]); ui() } });
for (const k of ['night', 'cut', 'sea', 'label']) $('#t-' + k).onclick = () => { st[k] = !st[k]; if (k == 'cut' && st.cut && cam.position.z < 25) goto(VIEWS.cut); dirty = true; ui() };
const toggle = () => { if (st.t >= T1) { st.t = T0; lastCam = '' } st.play = !st.play; ui() }; $('#play').onclick = toggle;
const jump = d => { const m = st.t / 60; let i = evIdx(m); i = d > 0 ? Math.min(EVENTS.length - 1, i + 1) : (m - EVENTS[i][0] > .05 ? i : Math.max(0, i - 1)); st.t = EVENTS[i][0] * 60; lastCam = ''; ui() }; $('#prev').onclick = () => jump(-1); $('#next').onclick = () => jump(1);
$('#seek').oninput = e => { st.t = clamp(W2T(e.target.value / 1000), T0, T1); lastCam = ''; prevT = st.t; ui() }; $('#speed').onchange = e => { st.speed = e.target.value };
const sheet = $('#refsheet'); $('#openref').onclick = () => { sheet.hidden = !sheet.hidden; if (!sheet.hidden) $('#closeref').focus() }; $('#closeref').onclick = () => { sheet.hidden = true; $('#openref').focus() };
addEventListener('keydown', e => { if (/INPUT|SELECT|BUTTON|A/.test(e.target.tagName) && e.key != 'Escape') return; if (e.key == 'Escape') sheet.hidden = true; else if (st.mode == 'sim') { if (e.key == ' ') { e.preventDefault(); toggle() } if (e.key == 'ArrowRight') jump(1); if (e.key == 'ArrowLeft') jump(-1) } });
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, Q ? 1 : mob ? 1.6 : 2)); renderer.setSize(w, h, false); cam.aspect = w / h; const panel = $(st.mode == 'sim' ? '#simp' : '#exp').offsetHeight || 0, top = $('header').offsetHeight || 0; const sh = (panel - top) / 2; cam.setViewOffset(w, h, 0, sh, w, h); pts.material.uniforms.uH.value = h * renderer.getPixelRatio() / (2 * Math.tan(cam.fov * D2 / 2)); dirty = true }
const ro = new ResizeObserver(size); ro.observe(document.body); ro.observe($('#exp')); ro.observe($('#simp'));

const vv = new V3(); function tagPos(e, x, y, z, M) { vv.set(x, warp(x, y), z).applyMatrix4(M).project(cam); const ok = vv.z < 1 && Math.abs(vv.x) < .97 && Math.abs(vv.y) < .95; if (ok) e.style.transform = `translate(${(vv.x + 1) / 2 * innerWidth}px,${(1 - vv.y) / 2 * innerHeight}px) translate(-50%,-100%)`; e.hidden = !ok; return ok ? [(vv.x + 1) / 2 * innerWidth, (1 - vv.y) / 2 * innerHeight] : null }
const autoSpeed = t => t < 28 ? 1 : t < 90 ? 6 : t < 9290 ? 150 : t < TB - 25 ? 9 : 3;
let last = performance.now(), slow = 0, frames = 0; // Q: 0 penuh, 1 resolusi rendah, 2 tanpa pantulan
function step(dt) {
  if (st.mode == 'sim' && st.play) { st.t += dt * (st.speed == 'auto' ? autoSpeed(st.t) : +st.speed); if (st.t >= T1) { st.t = T1; st.play = false; ui() } }
  if (st.mode == 'sim' && st.cam == 'auto') { const [id, a, b] = autoCam(st.t), k = a.map((v, i) => b[i] + (v - b[i]) * (id == 'c' || id == 'b' ? 1 : asp())); if (id != lastCam) { cam.position.set(...k); ctl.target.set(...b); lastCam = id } else if (st.play) { cam.position.lerp(vv.set(...k), .08); ctl.target.lerp(vv.set(...b), .08) } }
  if (fly) { fly.t += dt * 1000 / fly.ms; const k = sstep(0, 1, fly.t); cam.position.lerpVectors(fly.a, fly.b, k); ctl.target.lerpVectors(fly.c, fly.d, k); if (fly.t >= 1) fly = null }
  ctl.update(); const r = update(dt); cam.updateMatrixWorld();
  if (dirty) { renderer.shadowMap.needsUpdate = true; dirty = false } renderer.render(scene, cam);
  const ex = st.mode == 'explore'; const used = []; tags.forEach(({ e, p }) => { if (!ex || !st.label || !!p.cut != st.cut) { e.hidden = true; return } const q = tagPos(e, ...p.p, r.mB); if (q) { if (used.some(u => Math.abs(u[0] - q[0]) < 104 && Math.abs(u[1] - q[1]) < 34)) e.hidden = true; else used.push(q) } });
  ctags.forEach((e, i) => { if (!st.cut || !st.label || (ex && st.part != 'cut') || innerWidth < 900) { e.hidden = true; return } tagPos(e, comps[i].xc, -20, 0, i < 10 ? r.mB : r.mS) });
  if (!ex) { const m = st.t / 60, ev = EVENTS[evIdx(m)], tt = ev[1].replace(/^\d\d:\d\d – /, ''); if ($('#et').textContent != tt) { $('#et').textContent = tt; $('#ex').textContent = ev[2] } $('#clk').textContent = clock(st.t); $('#g1').textContent = Math.max(0, r.P.th).toFixed(1) + '°'; const l = r.P.li; $('#g2').textContent = Math.abs(l) < .5 ? '0°' : Math.abs(l).toFixed(0) + '° ' + (l > 0 ? 'starboard' : 'port'); $('#g3').textContent = r.away + ' / 20'; $('#g4').textContent = (st.t < 0 ? Math.max(0, r.k.L[0] - 134).toFixed(0) + ' m' : comps.filter(c => c.h > .6).length + ' / 16'); $('#g4l').textContent = st.t < 0 ? 'Jarak ke ais' : 'Petak dinaiki air'; if (document.activeElement != $('#seek') || st.play) $('#seek').value = T2W(st.t) * 1000; dia(r) }
}
function loop(now) { const dt = Math.min(.05, (now - last) / 1000); if (!document.hidden) { step(dt); frames++; if (now - last > 45) slow++; if (frames == 90) { if (slow > 50 && Q < 2) { Q++; size() } frames = slow = 0 } } last = now; requestAnimationFrame(loop) }
size(); { const [a, b] = VIEWS[st.part] || VIEWS.all; goto([a, b], 0) } if (st.mode == 'sim') { document.body.dataset.mode = 'sim'; ui() } else pick(st.part); $('#load').remove(); requestAnimationFrame(loop);
window.T1912 = { berg, st, step, path, comps, cam, ctl, renderer, goto, pose, setMode, geo };
}
