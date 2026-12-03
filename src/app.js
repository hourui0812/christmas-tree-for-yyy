import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createDream } from './dream.js';

// The exported HTML contains its own engine, typefaces and personal message.
const $ = (id) => document.getElementById(id);
const config = JSON.parse($('gift-config').textContent);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = () => innerWidth <= 760;
let celebrate = () => {};

function applyConfig() {
  $('dedication').textContent = config.recipient ? `To ${config.recipient}, with love.` : 'To my favorite person,';
  $('hero-message').textContent = config.message;
  $('letter-to').textContent = `亲爱的${config.recipient || '你'}：`;
  $('letter-from').textContent = config.sender || '一直喜欢你的人';
  $('letter-body').textContent = config.letter;
  $('gift-config').textContent = JSON.stringify(config).replace(/</g, '\\u003c');
  document.title = config.recipient ? `送给${config.recipient}的圣诞树` : '把星光送给你 · A Christmas for You';
}
applyConfig();

const dialogs = [$('letter-dialog'), $('custom-dialog')];
let letterTimer, wishTimer;
function openLetter() {
  if (letterTimer || $('letter-dialog').open) return;
  celebrate();
  playChime();
  $('open-gift').setAttribute('aria-busy', 'true');
  letterTimer = setTimeout(() => {
    if (!$('custom-dialog').open) $('letter-dialog').showModal();
    $('open-gift').removeAttribute('aria-busy'); letterTimer = null;
  }, reducedMotion ? 0 : 1650);
}
function makeWish() {
  celebrate(); playChime();
  $('wish-label').textContent = '愿我们岁岁年年，都在彼此身边。';
  clearTimeout(wishTimer);
  wishTimer = setTimeout(() => { $('wish-label').textContent = '轻触星光，替我们许个愿'; }, 6500);
}
$('wish').addEventListener('click', makeWish);
$('open-gift').addEventListener('click', openLetter);
document.querySelector('.wordmark').addEventListener('click', (e) => { e.preventDefault(); celebrate(); });
$('personalize').addEventListener('click', () => {
  for (const key of ['recipient', 'sender', 'message', 'letter']) $(key).value = config[key];
  $('custom-dialog').showModal();
});
document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => $(button.dataset.close).close()));
dialogs.forEach((dialog) => dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
}));
function readForm() {
  for (const key of ['recipient', 'sender', 'message', 'letter']) config[key] = $(key).value.trim();
  applyConfig();
}
$('custom-form').addEventListener('submit', (e) => { e.preventDefault(); readForm(); $('custom-dialog').close(); celebrate(); });
$('download').addEventListener('click', () => {
  readForm();
  const clone = document.documentElement.cloneNode(true);
  clone.querySelector('body').removeAttribute('class');
  clone.querySelectorAll('dialog').forEach((d) => d.removeAttribute('open'));
  clone.querySelector('#music').setAttribute('aria-pressed', 'false');
  clone.querySelector('#music').setAttribute('aria-label', '播放音乐');
  clone.querySelector('.music-label').textContent = '音乐关闭';
  clone.querySelector('#scene').removeAttribute('style');
  clone.querySelector('#open-gift').removeAttribute('aria-busy');
  clone.querySelector('#wish-label').textContent = '轻触星光，替我们许个愿';
  const url = URL.createObjectURL(new Blob(['<!doctype html>\n', clone.outerHTML], { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `送给${(config.recipient || '你').replace(/[<>:"/\\|?*]/g, '')}的圣诞树.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
});

// A quiet, original music-box arrangement. Sound starts only after a gesture.
let audio, master, musicOn = false, musicTimer, melodyIndex = 0;
const melody = [76,79,83,79,74,78,81,78,72,76,79,76,71,74,78,74,69,72,76,79,67,71,74,78,69,72,76,72,71,74,79,0];
function initAudio() {
  if (!audio) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    audio = new Audio(); master = audio.createGain(); master.gain.value = .32;
    const delay = audio.createDelay(1); delay.delayTime.value = .38;
    const feedback = audio.createGain(); feedback.gain.value = .23;
    const wet = audio.createGain(); wet.gain.value = .3;
    master.connect(audio.destination); master.connect(delay); delay.connect(feedback).connect(delay); delay.connect(wet).connect(audio.destination);
  }
  audio.resume().catch(() => {});
  return true;
}
function note(midi, time, volume = .22, duration = 2.7) {
  if (!midi) return;
  [1, 2.003, 3.97].forEach((ratio, i) => {
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = 440 * Math.pow(2, (midi - 69) / 12) * ratio;
    gain.gain.setValueAtTime(0, time); gain.gain.linearRampToValueAtTime(volume / (i * 5 + 1), time + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration / (i + 1));
    oscillator.connect(gain).connect(master); oscillator.start(time); oscillator.stop(time + duration + .1);
  });
}
function playChime() {
  if (!initAudio()) return;
  master.gain.cancelScheduledValues(audio.currentTime);
  master.gain.setTargetAtTime(.32, audio.currentTime, .02);
  [79,83,86,91].forEach((n,i) => note(n, audio.currentTime + i * .13, .09, 1.9));
}
function toggleMusic() {
  if (!initAudio()) return;
  musicOn = !musicOn;
  $('music').setAttribute('aria-pressed', String(musicOn));
  $('music').setAttribute('aria-label', musicOn ? '暂停音乐' : '播放音乐');
  document.querySelector('.music-label').textContent = musicOn ? '音乐开启' : '音乐关闭';
  if (musicOn) {
    master.gain.cancelScheduledValues(audio.currentTime); master.gain.setTargetAtTime(.32, audio.currentTime, .18);
    const step = () => {
      if (document.hidden) return;
      const n = melody[melodyIndex % melody.length]; note(n, audio.currentTime, .19);
      if (melodyIndex % 8 === 0) note([48,45,53,55][Math.floor(melodyIndex / 8) % 4], audio.currentTime, .19, 4);
      melodyIndex++;
    };
    step(); musicTimer = setInterval(step, 530);
  } else {
    clearInterval(musicTimer); master.gain.setTargetAtTime(.001, audio.currentTime, .25);
  }
}
$('music').addEventListener('click', toggleMusic);

function createScene() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x162331, .032);
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .1, 80);
  const renderer = new THREE.WebGLRenderer({ canvas: $('scene'), alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x071510, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const env = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = env.fromScene(room, .06).texture;
  room.dispose(); env.dispose();

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .9, .8, .78);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  const controls = new OrbitControls(camera, $('scene'));
  controls.target.set(0, 2.65, 0);
  controls.enableDamping = true; controls.dampingFactor = .045;
  controls.enablePan = false; controls.enableZoom = false;
  controls.minPolarAngle = 1.26; controls.maxPolarAngle = 1.62;
  controls.autoRotate = !reducedMotion; controls.autoRotateSpeed = .25;
  const layout = () => {
    camera.aspect = innerWidth / innerHeight;
    const small = mobile();
    camera.position.set(0, small ? 4.4 : 4.1, small ? 22 : 12.9);
    controls.target.set(0, small ? 2.7 : 2.65, 0);
    camera.clearViewOffset();
    camera.setViewOffset(innerWidth, innerHeight, -innerWidth * (small ? .12 : .15), innerHeight * (small ? -.08 : -.015), innerWidth, innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
    controls.update();
  };
  layout(); addEventListener('resize', layout);
  scene.add(new THREE.HemisphereLight(0xc2ddd2, 0x14291c, 1));
  const key = new THREE.DirectionalLight(0xe7ead0, 1.5); key.position.set(-3, 7, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x91c6bc, 1.5); rim.position.set(5, 4, -3); scene.add(rim);
  const goldLight = new THREE.PointLight(0xffbb53, 9, 9, 2); goldLight.position.set(0, 3, 2.4); scene.add(goldLight);
  const roseLight = new THREE.PointLight(0xffabc9, 7, 10, 2); roseLight.position.set(-2.8, 4.5, 2); scene.add(roseLight);

  let randomState = 25;
  const rand = () => { randomState = (randomState * 1664525 + 1013904223) >>> 0; return randomState / 4294967296; };
  const dream = createDream(scene, renderer, rand, reducedMotion, mobile());
  const tree = new THREE.Group(); scene.add(tree);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x3f2c1b, roughness: 1 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.08, .18, 4.7, 9), trunkMaterial);
  trunk.position.y = 2.4; tree.add(trunk);

  // Thousands of individually oriented pine needles give the silhouette real depth.
  const needleGeo = new THREE.ConeGeometry(.022, .27, 3, 1);
  needleGeo.translate(0, .11, 0);
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: .12 });
  const matrices = [], colors = [], twigs = [];
  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  const green = new THREE.Color();
  function surfaceRadius(y) { return 2.13 * Math.pow(Math.max(0, 1 - (y - .45) / 5.55), .87); }
  for (let level = 0; level < 28; level++) {
    const y = .55 + level * .185;
    const branches = Math.round(18 - level * .36);
    for (let b = 0; b < branches; b++) {
      const angle = b / branches * Math.PI * 2 + level * 2.399 + (rand() - .5) * .19;
      const reach = surfaceRadius(y) * (.89 + rand() * .21);
      const baseY = y + (rand() - .5) * .1;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      twigs.push(0, baseY + .08, 0, dx * reach, baseY - .15, dz * reach);
      const sprays = 10;
      for (let s = 0; s < sprays; s++) {
        const t = .16 + s / sprays * .84;
        const r = reach * t;
        const yy = baseY + .13 * Math.sin(t * Math.PI) - .17 * t;
        for (let k = 0; k < 11; k++) {
          const side = (k - 5) / 5;
          const width = (.08 + reach * .19) * (1.07 - t);
          dummy.position.set(dx * r - dz * side * width, yy + rand() * .055, dz * r + dx * side * width);
          const direction = new THREE.Vector3(dx * (.55 + rand() * .4) - dz * side * 1.1, .2 + rand() * .68, dz * (.55 + rand() * .4) + dx * side * 1.1).normalize();
          dummy.quaternion.setFromUnitVectors(up, direction);
          const scale = (.6 + rand() * .65) * (.72 + (1 - level / 28) * .28);
          dummy.scale.setScalar(scale); dummy.updateMatrix(); matrices.push(dummy.matrix.clone());
          green.setHSL(.395 + rand() * .03, .43 + rand() * .22, .035 + rand() * .045);
          if (rand() > .92) green.setHSL(.46, .13, .22 + rand() * .14);
          colors.push(green.clone());
        }
      }
    }
  }
  const needles = new THREE.InstancedMesh(needleGeo, needleMat, matrices.length);
  matrices.forEach((m, i) => { needles.setMatrixAt(i, m); needles.setColorAt(i, colors[i]); });
  needles.instanceMatrix.needsUpdate = true; tree.add(needles);
  const twigGeometry = new THREE.BufferGeometry(); twigGeometry.setAttribute('position', new THREE.Float32BufferAttribute(twigs, 3));
  tree.add(new THREE.LineSegments(twigGeometry, new THREE.LineBasicMaterial({ color: 0x204131, transparent: true, opacity: .9 })));
  for (let i = 0; i < 11; i++) {
    const y = .6 + i * .45;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(surfaceRadius(y) * .69, 1.1, 32), new THREE.MeshStandardMaterial({ color: 0x102b1a, roughness: 1, envMapIntensity: .1 }));
    cone.position.y = y + .33; tree.add(cone);
  }

  // Two fine wires, studded with little tungsten-like lights.
  const wirePoints = [], lights = [], lightColors = [], phases = [];
  for (let i = 0; i <= 650; i++) {
    const t = i / 650, y = .6 + t * 5.13;
    const angle = t * Math.PI * 2 * 6.65;
    const r = surfaceRadius(y) + .025;
    const p = new THREE.Vector3(Math.cos(angle) * r, y + Math.sin(angle * 2) * .035, Math.sin(angle) * r);
    wirePoints.push(p);
    if (i % 2 === 0) {
      lights.push(p.x, p.y, p.z);
      const c = new THREE.Color(i % 8 === 0 ? 0xf6b8d3 : i % 10 === 0 ? 0xe1e9ff : 0xffd99e);
      lightColors.push(c.r, c.g, c.b); phases.push(rand() * Math.PI * 2);
    }
  }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePoints), 650, .008, 4, false), new THREE.MeshStandardMaterial({ color: 0xc49e53, metalness: .7, roughness: .4 }));
  tree.add(wire);
  const lightGeometry = new THREE.BufferGeometry();
  lightGeometry.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
  lightGeometry.setAttribute('color', new THREE.Float32BufferAttribute(lightColors, 3));
  lightGeometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));
  const fairyMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, gain: { value: 1 }, pixelRatio: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute vec3 color; attribute float phase; varying vec3 vColor; varying float vShine; uniform float time; uniform float gain; uniform float pixelRatio;
    void main(){vColor=color;vShine=(.78+.22*sin(time*1.3+phase))*gain;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(56.,100.*pixelRatio/-mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vColor; varying float vShine; void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),3.);vec3 c=vColor*(1.8+3.*pow(max(0.,1.-r),8.));gl_FragColor=vec4(c*vShine,a);}`
  });
  tree.add(new THREE.Points(lightGeometry, fairyMaterial));

  const baubleGeo = new THREE.SphereGeometry(1, 22, 16);
  const palette = [0xe7c18c, 0xcf88a2, 0xf1d4c3, 0xf5e6d0, 0xa9b9cd];
  const baubleMats = palette.map((c, i) => new THREE.MeshPhysicalMaterial({ color: c, metalness: i === 1 ? .42 : .72, roughness: i === 1 ? .3 : .2, clearcoat: 1, clearcoatRoughness: .15 }));
  const capMat = new THREE.MeshStandardMaterial({ color: 0xc7a15b, metalness: .9, roughness: .2 });
  const capGeo = new THREE.CylinderGeometry(.037, .045, .048, 8);
  for (let i = 0; i < 76; i++) {
    const y = .9 + rand() * 4.55, a = i * 2.399;
    const radius = surfaceRadius(y) + .045;
    const orb = new THREE.Mesh(baubleGeo, baubleMats[i % palette.length]);
    const s = (.07 + rand() * .08) * (1.15 - y / 13);
    orb.scale.setScalar(s); orb.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    tree.add(orb);
    const cap = new THREE.Mesh(capGeo, capMat); cap.position.copy(orb.position); cap.position.y += s; tree.add(cap);
  }

  // Solid, bevelled, gold star with a soft photographic halo.
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .15 : .35;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: .09, bevelEnabled: true, bevelSize: .023, bevelThickness: .025, bevelSegments: 2, steps: 1 }), new THREE.MeshStandardMaterial({ color: 0xffdda0, emissive: 0xffb748, emissiveIntensity: 1.4, metalness: .8, roughness: .17 }));
  star.position.set(0, 6.02, 0); tree.add(star);

  function glowTexture() {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d'), gradient = ctx.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,'rgba(255,244,210,1)'); gradient.addColorStop(.08,'rgba(255,213,135,.8)'); gradient.addColorStop(.25,'rgba(255,196,95,.16)'); gradient.addColorStop(1,'rgba(255,196,95,0)');
    ctx.fillStyle = gradient; ctx.fillRect(0,0,128,128);
    return new THREE.CanvasTexture(canvas);
  }
  const glowMap = glowTexture();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0xffd68a, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(star.position); halo.scale.setScalar(1.75); tree.add(halo);
  const topperLight = new THREE.PointLight(0xffcd6d, 6, 4); topperLight.position.copy(star.position); tree.add(topperLight);

  const shadowCanvas = document.createElement('canvas'); shadowCanvas.width = shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d'), sg = sctx.createRadialGradient(64,64,10,64,64,64);
  sg.addColorStop(0,'rgba(0,0,0,.85)');sg.addColorStop(1,'rgba(0,0,0,0)');sctx.fillStyle=sg;sctx.fillRect(0,0,128,128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(7.3,7.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -.075; scene.add(shadow);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(2.45,2.45,.035,80), new THREE.MeshStandardMaterial({ color: 0x1b2530, roughness: 1, envMapIntensity: .1 }));
  skirt.position.y = -.046; scene.add(skirt);
  [2.4,2.47].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r,.008,4,120),capMat);ring.rotation.x=Math.PI/2;ring.position.y=-.02;scene.add(ring);
  });

  const giftGroup = new THREE.Group(); scene.add(giftGroup);
  function parcel(x,z,w,h,d,color,rotation) {
    const box = new THREE.Group(); box.position.set(x,h/2,z);box.rotation.y=rotation;
    const paper = new THREE.MeshStandardMaterial({ color, roughness:.49,metalness:.12 });
    const cube = new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,.025),paper);box.add(cube);
    const lid = new THREE.Mesh(new RoundedBoxGeometry(w+.035,.065,d+.035,2,.012),paper);lid.position.y=h/2;box.add(lid);
    const satin = new THREE.MeshStandardMaterial({color:0xd8bc80,metalness:.65,roughness:.32});
    box.add(new THREE.Mesh(new THREE.BoxGeometry(w+.045,h+.09,.08),satin));
    box.add(new THREE.Mesh(new THREE.BoxGeometry(.09,h+.095,d+.04),satin));
    for (const sign of [-1,1]) {
      const points = [new THREE.Vector3(0,h/2+.06,0),new THREE.Vector3(sign*.23,h/2+.28,.04),new THREE.Vector3(sign*.34,h/2+.16,-.025),new THREE.Vector3(0,h/2+.075,0)];
      const bow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),22,.028,6,false),satin);bow.scale.z=.65;box.add(bow);
    }
    giftGroup.add(box);
  }
  parcel(-.88,1.55,.81,.55,.62,0xb5788c,-.2);
  parcel(.06,1.91,.68,.38,.59,0xd7c6a3,.2);
  parcel(.89,1.19,.62,.76,.56,0x768b99,-.3);
  parcel(-1.55,.72,.48,.37,.51,0xa78d5a,.5);

  // Soft lights and a distant fir grove sit behind the hero tree.
  for (let i=0;i<26;i++) {
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:i%2?0xf6d9b7:0xf8c5e1,transparent:true,opacity:.14+rand()*.24,depthWrite:false,blending:THREE.AdditiveBlending}));
    sprite.position.set((rand()-.5)*21,rand()*9,-5-rand()*12);sprite.scale.setScalar(.2+rand()*.9);scene.add(sprite);
  }

  const snowCount = mobile()?650:1100;
  const snowPos=new Float32Array(snowCount*3), snowSpeed=new Float32Array(snowCount), snowSizes=new Float32Array(snowCount);
  for(let i=0;i<snowCount;i++){snowPos[i*3]=(rand()-.5)*23;snowPos[i*3+1]=rand()*15-1;snowPos[i*3+2]=(rand()-.5)*18;snowSpeed[i]=.16+rand()*.34;snowSizes[i]=1+rand()*2.8;}
  const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));snowGeo.setAttribute('size',new THREE.BufferAttribute(snowSizes,1));
  const snowMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pixelRatio:{value:renderer.getPixelRatio()}},vertexShader:`attribute float size;uniform float pixelRatio;varying float vAlpha;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*pixelRatio*8./-mv.z,1.,7.);vAlpha=.32+size*.08;}`,fragmentShader:`varying float vAlpha;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.82,.89,.81,pow(max(0.,1.-d),1.8)*vAlpha);}`});
  scene.add(new THREE.Points(snowGeo,snowMat));

  const magicCount=180, magicPos=new Float32Array(magicCount*3), magicVelocity=[];
  for(let i=0;i<magicCount;i++)magicVelocity.push(new THREE.Vector3((rand()-.5)*3,.5+rand()*3,(rand()-.5)*3));
  const magicGeo=new THREE.BufferGeometry();magicGeo.setAttribute('position',new THREE.BufferAttribute(magicPos,3));
  const magicMat=new THREE.PointsMaterial({color:0xffcf7e,map:glowMap,size:.16,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  const magic=new THREE.Points(magicGeo,magicMat);scene.add(magic);
  let celebrationTime=-100, elapsed=0, last=null;
  window.__seek=(time)=>{elapsed=Math.max(0,Number(time)||0);last=null;};
  celebrate=()=>{celebrationTime=elapsed;for(let i=0;i<magicCount;i++){magicPos[i*3]=(rand()-.5)*2.3;magicPos[i*3+1]=.3+rand()*2;magicPos[i*3+2]=(rand()-.5)*2.3;}};

  // The three-dimensional parcels can open the same letter as the main button.
  const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();let start;
  $('scene').addEventListener('pointerdown',(e)=>{start={x:e.clientX,y:e.clientY};});
  $('scene').addEventListener('pointerup',(e)=>{
    if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)return;
    pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);raycaster.setFromCamera(pointer,camera);
    if(raycaster.intersectObject(giftGroup,true).length)openLetter();
    else if(raycaster.intersectObject(star).length)makeWish();
  });
  $('scene').addEventListener('webglcontextlost',(e)=>{e.preventDefault();$('fallback').hidden=false;});
  $('scene').addEventListener('webglcontextrestored',()=>location.reload());
  function render(now) {
    requestAnimationFrame(render);
    if(document.hidden){last=now;return;}
    let realDelta=last===null?0:(now-last)/1000, dt=Math.min(realDelta,.05);last=now;
    if(window.__recording&&elapsed>=30){dt=0;realDelta=0;}
    elapsed+=realDelta;
    controls.update();
    fairyMaterial.uniforms.time.value=reducedMotion?0:elapsed;
    const age=elapsed-celebrationTime, pulse=Math.max(0,1-age/5);
    fairyMaterial.uniforms.gain.value=1+pulse*.65;
    halo.material.opacity=.4+(reducedMotion?0:Math.sin(elapsed*1.4)*.06)+pulse*.2;
    star.rotation.y=reducedMotion?0:Math.sin(elapsed*.3)*.18;
    bloom.strength=.88+pulse*.26;
    dream.update(elapsed, age, pulse);
    if(!reducedMotion){
      for(let i=0;i<snowCount;i++){
        snowPos[i*3+1]-=snowSpeed[i]*dt;
        snowPos[i*3]+=Math.sin(elapsed*.4+i)*dt*.035;
        if(snowPos[i*3+1]<-.25)snowPos[i*3+1]=12;
      }
      snowGeo.attributes.position.needsUpdate=true;
    }
    if(age>=0&&age<6&&!reducedMotion){
      magicMat.opacity=Math.max(0,1-age/5);
      for(let i=0;i<magicCount;i++){magicPos[i*3]+=magicVelocity[i].x*dt*.3;magicPos[i*3+1]+=magicVelocity[i].y*dt*.45;magicPos[i*3+2]+=magicVelocity[i].z*dt*.3;}
      magicGeo.attributes.position.needsUpdate=true;
    }else magicMat.opacity=0;
    composer.render();
    if(!window.__ready){window.__ready=true;document.body.classList.add('ready');}
  }
  requestAnimationFrame(render);
}
try { createScene(); }
catch(error) { console.error(error); $('fallback').hidden=false;document.body.classList.add('ready'); }
