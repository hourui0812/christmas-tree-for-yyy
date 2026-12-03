import * as THREE from 'three';

// Everything is generated locally: a moving night sky, stardust and a wish.
export function createDream(scene, renderer, random, reducedMotion, small) {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { time: { value: 0 }, aspect: { value: innerWidth / innerHeight } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.9999,1.);}`,
    fragmentShader: `varying vec2 vUv;uniform float time;uniform float aspect;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec2 uv=vUv;
        vec3 col=mix(vec3(.009,.017,.029),vec3(.018,.027,.049),uv.y);
        vec2 p=(uv-vec2(.68,.53))*vec2(aspect,.85);
        float cloud=exp(-dot(p,p)*3.5);
        col+=vec3(.025,.026,.035)*cloud;
        vec2 rose=(uv-vec2(.86,.7))*vec2(aspect,1.);
        col+=vec3(.063,.022,.04)*exp(-dot(rose,rose)*6.5);
        vec2 blue=(uv-vec2(.47,.63))*vec2(aspect,1.);
        col+=vec3(.014,.028,.048)*exp(-dot(blue,blue)*9.);
        float veils=sin(uv.x*7.+sin(uv.y*5.+time*.04)*.7+time*.015)*.5+.5;
        col+=vec3(.009,.011,.018)*veils*cloud;
        vec2 grid=uv*vec2(125.*aspect,125.);
        vec2 cell=floor(grid),local=fract(grid)-.5;
        float n=hash(cell);
        float star=pow(max(0.,1.-length(local)*6.),5.)*step(.989,n);
        col+=vec3(.7,.65,.58)*star*(.3+.7*pow(.5+.5*sin(time*.65+n*70.),2.));
        col*=1.-.25*length((uv-.5)*vec2(1.,.6));
        gl_FragColor=vec4(col,1.);
      }`
  }));
  sky.frustumCulled = false; sky.renderOrder = -1000; scene.add(sky);

  const count = small ? 1200 : 2000;
  const particles = new THREE.BufferGeometry();
  const progress = new Float32Array(count), scatter = new Float32Array(count * 3), sizes = new Float32Array(count), colors = new Float32Array(count * 3);
  const gold = new THREE.Color(0xffd69e), rose = new THREE.Color(0xf5b5d5), pearl = new THREE.Color(0xe4e6ff);
  for (let i = 0; i < count; i++) {
    progress[i] = random(); sizes[i] = .35 + Math.pow(random(), 3) * 2;
    const spread = i % 7 === 0 ? .34 : .085;
    scatter[i * 3] = (random() - .5) * spread;
    scatter[i * 3 + 1] = (random() - .5) * spread;
    scatter[i * 3 + 2] = (random() - .5) * spread;
    const color = (i % 5 === 0 ? pearl : i % 3 === 0 ? rose : gold);
    color.toArray(colors, i * 3);
  }
  particles.setAttribute('position', new THREE.BufferAttribute(scatter, 3));
  particles.setAttribute('progress', new THREE.BufferAttribute(progress, 1));
  particles.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  particles.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const stardust = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, pixelRatio: { value: renderer.getPixelRatio() }, pulse: { value: 0 } },
    vertexShader: `attribute float progress;attribute float size;attribute vec3 color;varying vec3 vColor;varying float vAlpha;
      uniform float time;uniform float pixelRatio;uniform float pulse;
      void main(){
        float t=fract(progress+time*.018);
        float a=t*6.2831853;
        vec3 p=vec3(cos(a)*2.65,3.1+sin(a)*1.5,sin(a)*2.3);
        p+=position;
        vColor=color;vAlpha=(.24+.76*pow(.5+.5*sin(a-time*.6),3.))*(.6+size*.25);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(size*pixelRatio*(40.+pulse*12.)/-mv.z,1.1,15.);
      }`,
    fragmentShader: `varying vec3 vColor;varying float vAlpha;
      void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;
        float core=pow(max(0.,1.-d),3.);
        float cross=pow(max(0.,1.-abs(p.x)*24.),2.)*pow(max(0.,1.-abs(p.y)*2.),4.)+pow(max(0.,1.-abs(p.y)*24.),2.)*pow(max(0.,1.-abs(p.x)*2.),4.);
        gl_FragColor=vec4(vColor*2.4,(core+cross*.15)*vAlpha);}`
  });
  const orbit = new THREE.Points(particles, stardust); orbit.frustumCulled = false; scene.add(orbit);

  // A loosely dotted celestial arc, behind the crown of the tree.
  const arcPositions = [], arcColors = [];
  for (let i = 0; i < 800; i++) {
    const a = random() * Math.PI * 2;
    const spread = .025 + Math.pow(random(), 6) * .28;
    const r = 3.3 + (random() - .5) * spread;
    arcPositions.push(Math.cos(a) * r * .88, 3.05 + Math.sin(a) * r, -1.7 + Math.sin(a) * .3);
    const color = i % 4 === 0 ? rose : gold; color.toArray(arcColors, i * 3);
  }
  const arcGeo = new THREE.BufferGeometry(); arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcPositions, 3)); arcGeo.setAttribute('color', new THREE.Float32BufferAttribute(arcColors, 3));
  const arc = new THREE.Points(arcGeo, new THREE.PointsMaterial({ color: 0xffe9ca, vertexColors: true, size: .014, transparent: true, opacity: .48, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(arc);

  // Petal-like bokeh is kept distant and soft; the tree remains the focal point.
  const blurCanvas = document.createElement('canvas'); blurCanvas.width = blurCanvas.height = 96;
  const ctx = blurCanvas.getContext('2d'), gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, 'rgba(255,255,255,.5)'); gradient.addColorStop(.5, 'rgba(255,255,255,.18)'); gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 96, 96);
  const blurMap = new THREE.CanvasTexture(blurCanvas), bokeh = [];
  for (let i = 0; i < 32; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: blurMap, color: i % 2 ? 0xf5b9d2 : 0xffdcaa, opacity: .09 + random() * .13, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sprite.position.set((random() - .5) * 18, random() * 11, -3 - random() * 7);
    const scale = .2 + random() * .65; sprite.scale.setScalar(scale);
    sprite.userData.y = sprite.position.y; sprite.userData.phase = random() * 10; scene.add(sprite); bokeh.push(sprite);
  }

  // A real particle constellation gathers into a heart when a wish is made.
  const heartCount = small ? 600 : 1000;
  const heartPosition = new Float32Array(heartCount * 3), heartTarget = new Float32Array(heartCount * 3), heartColor = new Float32Array(heartCount * 3), heartPhase = new Float32Array(heartCount);
  for (let i = 0; i < heartCount; i++) {
    const a = random() * Math.PI * 2, fill = i % 3 === 0 ? Math.sqrt(random()) : .97 + random() * .035;
    heartTarget[i * 3] = Math.pow(Math.sin(a), 3) * 1.48 * fill;
    heartTarget[i * 3 + 1] = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 * 1.48 * fill + 3.65;
    heartTarget[i * 3 + 2] = 2.65 + (random() - .5) * .25;
    heartPosition[i * 3] = (random() - .5) * 4;
    heartPosition[i * 3 + 1] = .3 + random() * 1.2;
    heartPosition[i * 3 + 2] = (random() - .5) * 3;
    (i % 3 === 0 ? gold : rose).toArray(heartColor, i * 3); heartPhase[i] = random();
  }
  const heartGeo = new THREE.BufferGeometry();
  heartGeo.setAttribute('position', new THREE.BufferAttribute(heartPosition, 3)); heartGeo.setAttribute('target', new THREE.BufferAttribute(heartTarget, 3)); heartGeo.setAttribute('color', new THREE.BufferAttribute(heartColor, 3)); heartGeo.setAttribute('phase', new THREE.BufferAttribute(heartPhase, 1));
  const heartMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { age: { value: 100 }, pixelRatio: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute vec3 target;attribute vec3 color;attribute float phase;varying vec3 vColor;varying float vAlpha;uniform float age;uniform float pixelRatio;
      void main(){float ease=1.-pow(1.-clamp(age/1.65,0.,1.),3.);vec3 p=mix(position,target,ease);
        p.y+=max(0.,age-3.)*(.25+phase*.35);p.x+=sin(age*2.+phase*30.)*.03;
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((1.2+phase*2.)*35.*pixelRatio/-mv.z,1.,12.);
        vColor=color;vAlpha=smoothstep(0.,.3,age)*(1.-smoothstep(3.4,6.,age))*(.35+phase*.65);}`,
    fragmentShader: `varying vec3 vColor;varying float vAlpha;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vColor*3.,pow(max(0.,1.-r),2.)*vAlpha);}`
  });
  const heart = new THREE.Points(heartGeo, heartMat); heart.frustumCulled = false; heart.renderOrder = 3; heart.visible = false; scene.add(heart);
  return {
    update(time, wishAge, pulse) {
      const t = reducedMotion ? 0 : time;
      sky.material.uniforms.time.value = t; sky.material.uniforms.aspect.value = innerWidth / innerHeight;
      stardust.uniforms.time.value = t; stardust.uniforms.pulse.value = pulse;
      orbit.rotation.y = Math.sin(t * .11) * .16;
      arc.material.opacity = .37 + Math.sin(t * .5) * .08;
      bokeh.forEach((p) => { p.position.y = p.userData.y + Math.sin(t * .15 + p.userData.phase) * .3; });
      heart.visible = !reducedMotion && wishAge >= 0 && wishAge < 6;
      heartMat.uniforms.age.value = wishAge;
    }
  };
}
