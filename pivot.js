/* The Fulstone pivot: an aerial center-pivot field that doubles as a year.
   One turn of the arm = four seasons, winter at the top, running clockwise.
   Ground and crop are a WebGL shader; arm, spray, cattle and labels are 2D canvas. */
(() => {
  const SEASONS = [
    ['Winter', 'Sale season and new calves', 'Last year’s calves sell by video in December and January, and the next ones start arriving in the cold.', 'm02', 'A newborn calf being tagged in the pasture'],
    ['Spring', 'Branding and water on', 'Every calf gets the Fulstone brand. Then the pivots start up, sending compost tea out with the water.', 'm04', 'A crew branding a calf in an open field'],
    ['Summer', 'Cutting and baling hay', 'Cut it, dry it, bale it, stack it, and go again, while the herd grazes range under the Sierra.', 'm07', 'A tractor working among fresh bales at golden hour'],
    ['Fall', 'Bringing the herd home', 'The last hay goes in the stack. Horses and dogs trail the cattle home to clean up the fields.', 'm10', 'A rider and dogs trailing cattle down a dusty road'],
  ];
  /* the dial is turned so winter (December to February) is centered at the top */
  const TILT = 1 / 24;
  const COLORS = ['#cbc4ad','#b9ae88','#9ea160','#7ba043','#4e8c33','#3f7d2b','#548e30','#2f7029','#6f9438','#ad9b48','#c4a354','#c6b688']
    .map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));

  const hero = document.querySelector('.hero');
  const slot = document.querySelector('.field');
  const gc = document.getElementById('ground');
  const oc = document.getElementById('overlay');
  const knob = document.getElementById('knob');
  const callout = document.getElementById('today');
  const hub = document.getElementById('hub');
  const out = { month: document.getElementById('r-month'), title: document.getElementById('r-title'), text: document.getElementById('r-text'), img: document.getElementById('r-img') };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2, mod1 = v => ((v % 1) + 1) % 1;

  const now = new Date();
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const today = mod1((now.getMonth() + (now.getDate() - .5) / days) / 12 - TILT);
  let arm = today, target = today, reveal = still ? 1 : 0, shown = -1;
  /* the arm walks by itself, one turn every LAP seconds, and stops for a moment on today's date */
  const LAP = 96, HOLD = 4500, AFTER_TOUCH = 8000;
  let playing = !still, resumeAt = 0, wasToday = false;
  const dateName = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  callout.textContent = 'Today, ' + dateName;
  let W = 0, H = 0, cx = 0, cy = 0, R = 0, dpr = 1, visible = true, dragging = false, t0 = 0;

  /* ---------- ground shader ---------- */
  const gl = gc.getContext('webgl', { antialias: false, alpha: true, preserveDrawingBuffer: true });
  let U = null;
  const FS = `
precision highp float;
uniform vec2 uRes, uC; uniform float uR, uArm, uRev, uStart, uPx, uWide; uniform vec3 uS[12];
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.; a*=.5; } return s; }
float near(float t,float m){ float d=abs(t*12.-m-.5); d=min(d,12.-d); return max(0.,1.-d); }
vec3 desert(vec2 q){
  float n=fbm(q*2.2);
  vec3 c=mix(vec3(.875,.865,.79),vec3(.80,.80,.70),smoothstep(.3,.75,n));
  vec2 g=q*46.; vec2 id=floor(g); vec2 f=fract(g)-.5-(vec2(hash(id),hash(id+7.))-.5)*.6;
  float quiet=mix(.32,1.,uWide<.5?.6:smoothstep(-1.5,-.95,q.x));
  float sz=.12+.3*hash(id+11.); float clump=smoothstep(.42,.68,fbm(q*5.5+31.)); float brush=step(1.-clump*.85,hash(id+3.))*smoothstep(sz,sz*.55,length(f*vec2(1.,1.25)));
  c=mix(c,vec3(.47,.53,.40),brush*.6*quiet); c*=1.-.05*clump*quiet;
  return c;
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 q=(px-uC)/uR; float r=length(q); float e=1.5*uPx/uR;
  vec3 c=desert(q);
  /* the river, willows both sides */
  float rx=mix(1.53,1.36,uWide)+.13*sin(q.y*2.3+.6)+.05*sin(q.y*6.1);
  float d=abs(q.x-rx)+(noise(q*18.)-.5)*.045;
  c=mix(c,vec3(.44,.54,.32),smoothstep(.10,.055,d)*.85);
  c=mix(c,vec3(.38,.55,.60),smoothstep(.022,.014,abs(q.x-rx)));
  /* neighbouring pivots */
  vec2 q2=q-vec2(1.02,-1.52); float r2=length(q2);
  vec3 n2=mix(vec3(.47,.60,.32),vec3(.56,.66,.36),noise(q*30.))*(1.-.10*smoothstep(.02,.0,abs(fract(r2*7.)-.5)));
  c=mix(c,n2,smoothstep(.7+e,.7-e,r2)*.8*uWide);
  vec2 q3=q-vec2(1.12,1.5); float r3=length(q3);
  vec3 n3=mix(vec3(.75,.66,.40),vec3(.69,.62,.38),noise(q*30.));
  c=mix(c,n3,smoothstep(.62+e,.62-e,r3)*.8*uWide);
  /* two-track road in to the pivot point */
  float road=smoothstep(.012,.006,abs(abs(q.y-q.x*.02)-.012))*step(q.x,0.)*step(-1.09,q.x);

  /* the ring road, then the field itself */
  c=mix(c,vec3(.90,.875,.78),smoothstep(1.045+e,1.045-e,r)*.9);
  float inside=smoothstep(1.+e,1.-e,r);
  if(inside>0.){
    float t=fract(atan(q.x,-q.y)/6.2831853+1.);
    float tw=fract(t+.0416667+(noise(q*9.)-.5)*.022+1.);
    vec3 f=vec3(0.); float ws=0.;
    for(int i=0;i<12;i++){ float w=near(tw,float(i)); f+=uS[i]*w; ws+=w; }
    f/=max(ws,.001);
    float n=fbm(q*7.+3.);
    f*=.80+.30*n+.14*noise(q*uR/uPx*.16);
    vec2 dir=vec2(.94,.34); vec2 b=vec2(dot(q,dir),dot(q,vec2(-dir.y,dir.x)));
    f*=1.-.045*sin(b.y*uR/uPx*1.25);              /* planted rows */
    /* cuttings: windrows and bales */
    float cut=near(tw,5.)+near(tw,6.)*.9+near(tw,8.);
    float band=smoothstep(.1,.6,sin(b.y*62.));
    f=mix(f,mix(f*1.02,vec3(.74,.76,.42),band),clamp(cut,0.,1.)*.62);
    float bal=near(tw,6.)+near(tw,8.);
    vec2 bg=vec2(b.x*17.,b.y*62./6.2831853-.25); vec2 bi=floor(bg); vec2 bf=fract(bg)-.5; bf.x+=(hash(bi)-.5)*.5;
    float bx=step(abs(bf.x),.17)*step(abs(bf.y),.19); float sh=step(abs(bf.x-.09),.17)*step(abs(bf.y-.14),.19);
    float on=step(.34,bal)*step(.1,r);
    f=mix(f,f*.55,sh*on*.8); f=mix(f,vec3(.45,.55,.22),bx*on);
    /* frost */
    float cold=clamp(near(tw,0.)+near(tw,11.)*.7+near(tw,1.)*.7,0.,1.);
    f=mix(f,vec3(.95,.95,.93),cold*smoothstep(.42,.72,fbm(q*5.+9.))*.72);
    /* wet ground behind the arm */
    float beh=fract(uArm-t+1.); float wet=exp(-beh*10.)*(1.-smoothstep(.93,1.,beh));
    f=mix(f,f*f*1.15+vec3(-.01,.03,0.),wet*.6);
    /* wheel tracks */
    float k=r*7.5; float tr=abs(fract(k+.5)-.5)/7.5*uR; 
    f*=1.-mix(.10,.17,uWide)*smoothstep(1.3*uPx,.3*uPx,abs(tr-1.5*uPx))*step(.5,k)*step(k,7.4);
    /* not yet watered this turn */
    vec3 dry=mix(vec3(.80,.74,.58),vec3(.73,.67,.50),n)*(1.-.04*sin(b.y*uR/uPx*1.25));
    float gone=fract(t-uStart+1.); f=mix(f,dry,step(uRev,gone));
    c=mix(c,f,inside);
  }
  c=mix(c,vec3(.88,.86,.76),road*.3);
  c+=(hash(px*.7)-.5)*.035;
  float fade=smoothstep(uRes.y,uRes.y-90.*uPx,px.y);
  gl_FragColor=vec4(c*fade,fade);
}`;
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      U = n => gl.getUniformLocation(pr, n);
      gl.uniform3fv(U('uS[0]'), new Float32Array(COLORS.flat()));
      const L = {}; ['uRes', 'uC', 'uR', 'uArm', 'uRev', 'uStart', 'uPx', 'uWide'].forEach(n => L[n] = U(n));
      U = L;
    }
  }
  function drawGround() {
    if (!U) return;
    gl.viewport(0, 0, gc.width, gc.height);
    gl.uniform2f(U.uRes, gc.width, gc.height); gl.uniform2f(U.uC, cx * dpr, cy * dpr);
    gl.uniform1f(U.uR, R * dpr); gl.uniform1f(U.uArm, mod1(arm)); gl.uniform1f(U.uPx, dpr);
    gl.uniform1f(U.uWide, W > 900 ? 1 : 0);
    gl.uniform1f(U.uStart, today); gl.uniform1f(U.uRev, reveal >= 1 ? 1.1 : reveal);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- cattle: they live in the fall and winter ground and shy from the arm ---------- */
  const cows = Array.from({ length: 30 }, (_, i) => {
    const a = (8.75 + Math.random() * 2.5) / 12, r = .3 + Math.random() * .6;
    return { x: Math.sin(a * TAU) * r, y: -Math.cos(a * TAU) * r, h: Math.random() * TAU, v: 0, c: i % 9 === 0 ? '#6e2f1a' : '#191613', calf: i % 4 === 1 };
  });
  function moveCows(dt) {
    const ax = Math.sin(arm * TAU), ay = -Math.cos(arm * TAU);
    for (const c of cows) {
      const r = Math.hypot(c.x, c.y) || .001, a = mod1(Math.atan2(c.x, -c.y) / TAU);
      const along = c.x * ax + c.y * ay, side = c.x * -ay + c.y * ax;
      let want = null, speed = Math.random() < .5 ? .004 : 0;
      if (along > 0 && Math.abs(side) < .13) { want = Math.atan2(ax * Math.sign(side || 1), -ay * Math.sign(side || 1)); speed = .3; }
      else if (a < 8.6 / 12 || a > 11.4 / 12) { const h = 10 / 12 * TAU; want = Math.atan2(-Math.cos(h) * .6 - c.y, Math.sin(h) * .6 - c.x); speed = .1; }
      else if (r > .92 || r < .2) { want = Math.atan2(c.y * (r > .9 ? -1 : 1), c.x * (r > .9 ? -1 : 1)); speed = .03; }
      if (want !== null) { let d = want - c.h; d = Math.atan2(Math.sin(d), Math.cos(d)); c.h += d * Math.min(1, dt * 7); }
      else c.h += (Math.random() - .5) * dt * 1.6;
      c.v += (speed - c.v) * Math.min(1, dt * 4);
      c.x += Math.cos(c.h) * c.v * dt; c.y += Math.sin(c.h) * c.v * dt;
      const nr = Math.hypot(c.x, c.y); if (nr > .97) { c.x *= .97 / nr; c.y *= .97 / nr; }
    }
  }

  /* ---------- overlay ---------- */
  const x = oc.getContext('2d');
  function drawOverlay() {
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    const s = R / 400;
    /* where one season meets the next */
    x.strokeStyle = 'rgba(23,33,15,.45)'; x.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { const b = (i + .5) / 4 * TAU, a = Math.sin(b), c = -Math.cos(b); x.beginPath(); x.moveTo(cx + a * (R + 2), cy + c * (R + 2)); x.lineTo(cx + a * (R + 13), cy + c * (R + 13)); x.stroke(); }
    /* today's date, marked on the field */
    { const a = today * TAU, c = Math.sin(a), e = -Math.cos(a); x.strokeStyle = '#f2602e'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + c * R * .93, cy + e * R * .93); x.lineTo(cx + c * (R + 13), cy + e * (R + 13)); x.stroke(); }
    /* cattle */
    if (reveal >= 1) for (const c of cows) {
      const k = Math.max(.62, s) * (c.calf ? .68 : 1);
      x.save(); x.translate(cx + c.x * R, cy + c.y * R); x.rotate(c.h);
      x.fillStyle = 'rgba(40,30,10,.32)'; x.beginPath(); x.ellipse(2.5 * k, 3 * k, 6.5 * k, 3 * k, 0, 0, TAU); x.fill();
      x.fillStyle = c.c; x.beginPath(); x.ellipse(0, 0, 6.4 * k, 2.9 * k, 0, 0, TAU); x.fill();
      x.beginPath(); x.ellipse(7 * k, 0, 2.4 * k, 1.6 * k, 0, 0, TAU); x.fill(); x.restore();
    }
    /* live weather over the field */
    const sky = hero.dataset.sky, clock = performance.now() / 1000;
    if (sky && sky !== 'clear') {
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip();
      for (let i = 0; i < 3; i++) {
        const px = cx + (((clock * .012 + i * .37) % 1) * 3 - 1.5) * R, py = cy + (i - 1) * R * .55, r = R * (.42 + i * .08);
        for (const [u, v, k] of [[0, 0, 1], [.7, .18, .75], [-.65, .12, .7]]) { const X = px + u * r, Y = py + v * r, g = x.createRadialGradient(X, Y, 0, X, Y, r * k); g.addColorStop(0, 'rgba(20,32,30,.24)'); g.addColorStop(.6, 'rgba(20,32,30,.13)'); g.addColorStop(1, 'rgba(20,32,30,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); }
      }
      if (sky !== 'cloud') { x.strokeStyle = 'rgba(214,232,240,.6)'; x.fillStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1; x.beginPath();
        for (let i = 0; i < 170; i++) { const a = mod1(Math.sin(i * 12.9898) * 43758.5453), b = mod1(Math.sin(i * 78.233) * 12543.123), z = .5 + mod1(Math.sin(i * 39.425) * 9631.77), fall = sky === 'snow' ? .09 : .9, Y = cy + (((b + clock * fall * z) % 1) * 2 - 1) * R, X = cx + (a * 2 - 1) * R + (sky === 'snow' ? Math.sin(clock + i) * 6 : 0);
          if (sky === 'snow') { x.moveTo(X, Y); x.arc(X, Y, 1 + z, 0, TAU); } else { x.moveTo(X, Y); x.lineTo(X - 2, Y + 11 * z); } }
        sky === 'snow' ? x.fill() : x.stroke(); }
      x.restore();
    }
    /* the arm, drawn pointing up then turned */
    x.save(); x.translate(cx, cy);
    const ang = arm * TAU, sx = 9 * s, sy = 11 * s;
    const lx = Math.cos(-ang) * sx - Math.sin(-ang) * sy, ly = Math.sin(-ang) * sx + Math.cos(-ang) * sy;
    x.rotate(ang);
    const w = 5 * s + 1, L = R * .985;
    const mist = x.createLinearGradient(-44 * s, 0, 44 * s, 0);
    mist.addColorStop(0, 'rgba(240,250,255,0)'); mist.addColorStop(.5, 'rgba(240,250,255,.6)'); mist.addColorStop(1, 'rgba(240,250,255,0)');
    x.fillStyle = mist; x.fillRect(-44 * s, -L, 88 * s, L - 14 * s);
    x.fillStyle = 'rgba(255,255,255,.85)';
    const drops = Math.round(R * 1.6);
    for (let i = 0; i < drops; i++) { const o = (Math.random() + Math.random() - 1) * 46 * s, z = .5 + Math.random() * 1.1; x.globalAlpha = .25 + Math.random() * .6; x.fillRect(o, -(14 * s + Math.random() * (L - 14 * s)), z, z); }
    x.globalAlpha = 1;
    const truss = (dx, dy, shadow) => {
      x.save(); x.translate(dx, dy);
      x.strokeStyle = shadow ? 'rgba(20,28,10,.34)' : '#f4f6f3'; x.lineWidth = Math.max(1, 1.5 * s);
      x.beginPath(); x.moveTo(-w, 0); x.lineTo(-w, -L); x.moveTo(w, 0); x.lineTo(w, -L);
      const n = 45; for (let i = 0; i < n; i++) { const a = -L * i / n, b = -L * (i + 1) / n; x.moveTo(i % 2 ? -w : w, a); x.lineTo(i % 2 ? w : -w, b); }
      x.stroke();
      if (!shadow) { x.strokeStyle = '#8d9891'; x.lineWidth = Math.max(1.2, 2 * s); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -L); x.stroke(); }
      for (let k = 1; k <= 7; k++) {
        const y = -R * k / 7.5; x.strokeStyle = shadow ? 'rgba(20,28,10,.34)' : '#f4f6f3'; x.lineWidth = Math.max(1.2, 2 * s);
        x.beginPath(); x.moveTo(-15 * s, y); x.lineTo(15 * s, y); x.stroke();
        x.fillStyle = shadow ? 'rgba(20,28,10,.34)' : '#1b1e19';
        for (const q of [-15, 15]) x.fillRect((q - 5) * s, y - 2.4 * s, 10 * s, 4.8 * s);
      }
      x.restore();
    };
    truss(lx, ly, true); truss(0, 0, false);
    x.restore();
  }

  /* ---------- season buttons and readout ---------- */
  const picks = SEASONS.map((m, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mo'; b.textContent = m[0]; b.setAttribute('aria-label', `${m[0]}: ${m[1]}`);
    b.addEventListener('click', e => { e.stopPropagation(); skip(); setTo(i / 4); });
    slot.append(b); return b;
  });
  SEASONS.forEach(m => { const i = new Image(); i.decoding = 'async'; m.im = i; });
  const warm = () => SEASONS.forEach(m => m.im.src = `media/${m[3]}.jpg`);
  function say() {
    const i = Math.floor(mod1(arm + 1 / 8) * 4) % 4;
    knob.setAttribute('aria-valuenow', i + 1);
    const m = SEASONS[i], gap = Math.abs(mod1(arm - today + .5) - .5), isToday = reveal >= 1 && gap < .01;
    if (isToday !== wasToday || i !== shown) out.month.textContent = isToday ? 'Today, ' + dateName : m[0] + ' on the ranch';
    wasToday = isToday; hero.classList.toggle('is-today', isToday);
    if (i === shown) return; shown = i;
    picks.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    out.title.textContent = m[1]; out.text.textContent = m[2];
    out.img.src = `media/${m[3]}.jpg`; out.img.alt = m[4];
    knob.setAttribute('aria-valuetext', `${m[0]}: ${m[1]}. ${m[2]}`);
  }
  function placeKnob() {
    const a = arm * TAU;
    const px = cx + Math.sin(a) * R * .86, py = cy - Math.cos(a) * R * .86;
    knob.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%) rotate(${a}rad)`;
  }

  /* ---------- loop ---------- */
  let last = 0, raf = 0;
  function frame(t) {
    raf = 0;
    const dt = Math.min(.12, (t - last) / 1000 || .016); last = t;
    if (reveal < 1) {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / 1900), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      reveal = p >= 1 ? 1 : e; arm = target = today + (p >= 1 ? 0 : e);
      if (p >= 1) { hero.classList.add('ready'); resumeAt = t + HOLD; say(); }
    } else {
      if (playing && !dragging && t > resumeAt) {
        const go = dt / LAP, left = mod1(today - target);
        if (left > 1e-6 && left <= go) { target += left; resumeAt = t + HOLD; } else target += go;
      }
      const d = target - arm; arm += Math.abs(d) < .0004 ? d : d * Math.min(1, dt * (dragging ? 16 : 5));
      moveCows(dt); say();
    }
    drawGround(); drawOverlay(); placeKnob();
    if (visible && !(still && !playing && !dragging && Math.abs(target - arm) < .0005)) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  function size() {
    const h = hero.getBoundingClientRect(), f = slot.getBoundingClientRect();
    W = h.width; H = h.height; dpr = Math.min(devicePixelRatio || 1, W > 900 ? 1.75 : 2);
    cx = f.left - h.left + f.width / 2; cy = f.top - h.top + f.height / 2;
    R = Math.min(f.width, f.height) / 2 - (f.width > 520 ? 70 : 50);
    for (const c of [gc, oc]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    picks.forEach((b, i) => { const a = i / 4 * TAU, r = R + (f.width > 520 ? 36 : 27); b.style.transform = `translate(-50%,-50%) translate(${Math.sin(a) * r}px,${-Math.cos(a) * r}px)`; });
    hub.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`;
    callout.style.transform = `translate(${cx + Math.sin(today * TAU) * R * .52}px,${cy - Math.cos(today * TAU) * R * .52}px) translate(-50%,-50%)`;
    drawGround(); drawOverlay(); placeKnob(); kick();
  }

  /* ---------- input ---------- */
  const at = e => { const h = hero.getBoundingClientRect(); return { x: e.clientX - h.left - cx, y: e.clientY - h.top - cy }; };
  const setTo = v => { let d = mod1(v) - mod1(target); if (d > .5) d -= 1; if (d < -.5) d += 1; target += d; resumeAt = performance.now() + AFTER_TOUCH; kick(); };
  const pointTo = e => { const p = at(e); setTo(Math.atan2(p.x, -p.y) / TAU); };
  const skip = () => { if (reveal < 1) { reveal = 1; arm = target = today; hero.classList.add('ready'); resumeAt = performance.now() + HOLD; say(); } };
  function start(e) { skip(); dragging = true; hero.classList.add('dragging'); e.currentTarget.setPointerCapture(e.pointerId); }
  function end() { if (dragging) resumeAt = performance.now() + AFTER_TOUCH; dragging = false; hero.classList.remove('dragging'); }
  knob.addEventListener('pointerdown', e => { start(e); });
  knob.addEventListener('pointermove', e => { if (dragging) pointTo(e); });
  ['pointerup', 'pointercancel'].forEach(n => knob.addEventListener(n, end));
  /* mouse can grab the field anywhere; touch taps a season so the page still scrolls */
  slot.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; const p = at(e); if (Math.hypot(p.x, p.y) > R + 44) return; if (e.pointerType === 'mouse') { e.preventDefault(); start(e); pointTo(e); } });
  slot.addEventListener('pointermove', e => { if (dragging) pointTo(e); });
  ['pointerup', 'pointercancel'].forEach(n => slot.addEventListener(n, end));
  slot.addEventListener('click', e => { const p = at(e); if (Math.hypot(p.x, p.y) <= R + 44) { skip(); pointTo(e); } });
  knob.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; let v;
    if (step) v = (Math.floor(mod1(target + 1 / 8) * 4) + step) / 4;
    else if (e.key === 'Home') v = 0; else if (e.key === 'End') v = 3 / 4; else return;
    e.preventDefault(); skip(); setTo(v);
  });

  const showPlay = () => { hub.classList.toggle('off', !playing); hub.setAttribute('aria-label', playing ? 'Pause the moving pivot' : 'Play the moving pivot'); };
  hub.addEventListener('click', () => { skip(); playing = !playing; resumeAt = 0; if (!playing) target = arm; showPlay(); kick(); });
  showPlay();

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(hero);
  new ResizeObserver(size).observe(hero);
  say(); if (still) hero.classList.add('ready');
  /* never leave the field unwatered: if the browser pauses animation (background tab, slow device), finish the intro */
  setTimeout(() => { if (reveal < 1) { skip(); drawGround(); drawOverlay(); placeKnob(); } }, 3200);
  document.fonts?.ready.then(size);
  addEventListener('load', () => setTimeout(warm, 600));
})();
