// The moving background: sun through a window with a tree outside, drawn on one
// small WebGL canvas and tinted by the resume's colour. It answers the pointer and clicks, holds still
// while someone types, and stops when the tab is hidden. With reduced motion it
// draws one still frame. Without WebGL the CSS window stays.
const FLOW = (() => {
  const head = `precision highp float;uniform vec2 r;uniform float T,lit;uniform vec2 m;uniform vec4 P[3];uniform vec3 c0,c1,c2,c3;uniform vec4 w;
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
#define smoothstep ss
float h1(vec2 p){p=fract(p*vec2(127.31,311.77));p+=dot(p,p+34.53);return fract(p.x*p.y*95.43);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
vec2 at(){return (gl_FragCoord.xy-.5*r)/r.y;}
// a ring that spreads from a click and fades: x = height, y = how strong here
vec2 ring(vec2 p,float speed,float freq,float wide){vec2 o=vec2(0);for(int i=0;i<3;i++){float a=P[i].z;if(P[i].w<=0.||a>5.)continue;float d=length(p-P[i].xy)-a*speed;float e=exp(-d*d/(wide*wide))*exp(-a*.9)*smoothstep(0.,.25,a)*P[i].w;o+=vec2(sin(d*freq)*e,e);}return o;}
void out4(float v,vec2 p){v=max(v,0.);if(v>.66)v=.66+.34*(1.-exp(-(v-.66)/.34));vec3 c=v<.333?mix(c0,c1,v*3.):v<.666?mix(c1,c2,v*3.-1.):mix(c2,c3,v*3.-2.);c+=(h1(gl_FragCoord.xy+fract(T)*61.)-.5)/170.;float k=w.z<0.?1.:smoothstep(w.z,w.z-w.w,length(p-w.xy)+.10*(ns(p*3.+4.)-.5));gl_FragColor=vec4(c,k);}
`;
  const src = {
    // Sun through a window, with a tree moving outside it.
    window: `float leaves(vec2 q,float seed,float soft,float dens){vec2 i=floor(q),f=q-i;float s=1.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),id=i+o+seed;float a=h1(id),b=h1(id+9.7);float keep=smoothstep(.0,.12,dens*1.15+.55*(ns(id*.23)-.5)-a);if(keep<=0.)continue;vec2 c=o+.2+.6*vec2(b,h1(id+3.3))-f;float an=2.5+1.9*(b-.5)+.30*sin(T*(.7+.5*a)+a*6.3+id.x*.5)+.10*sin(T*2.1+b*6.3);float C=cos(an),S=sin(an);vec2 l=mat2(C,-S,S,C)*c/(.74+.36*b);l.y+=.16*l.x*l.x*(b-.5)*2.;float d=abs(l.y)-.25*(1.-l.x*l.x)*(1.-.30*l.x);float k=smoothstep(soft,-soft,max(d,abs(l.x)-1.));s*=1.-k*keep;}return 1.-s;}
void main(){vec2 p=at();vec2 g=ring(p,.55,9.,.30);vec2 q=mat2(.934,.357,-.23,.973)*(p+vec2(.10,-.02)-m*.035);q.x+=.28*q.y;
vec2 pane=vec2(.46,.40),u=q/pane+vec2(.5,.5);float far=smoothstep(-.9,.9,p.x-p.y*.6);float e=.030+.055*far;vec2 c=abs(fract(u)-.5);vec2 half_=vec2(.472,.466);float bars=smoothstep(half_.x+e,half_.x-e,c.x)*smoothstep(half_.y+e,half_.y-e,c.y);float frame=smoothstep(1.53,1.46,abs(u.x-.5-.0))*smoothstep(2.05,1.95,abs(u.y-.5));
vec2 wind=.030*vec2(sin(T*.45+q.y*1.6)+.5*sin(T*.83+q.x*2.2),.6*sin(T*.37+q.x*1.3))+g.x*.05;
float dens=.16+.62*smoothstep(-.25,.75,q.x*.85+q.y*.55+.18)+.22*smoothstep(-.35,-.9,q.x);
float L1=leaves((q+wind)*6.4,3.,.24+.14*far,dens),L2=leaves((q+wind*1.6)*9.5+4.,21.,.22+.14*far,dens),L3=leaves((q+wind*.6)*4.1+9.,47.,.46,dens*.9);float bough=1.-smoothstep(.0,.055,abs(q.y-.30+.42*(q.x-.2)-.07*sin(q.x*4.+T*.4)-wind.y));float shade=1.-(1.-.66*L1)*(1.-.60*L2)*(1.-.45*L3)*(1.-.45*bough*smoothstep(-.1,.3,q.x));
float light=bars*frame*(1.-shade);float fall=exp(-dot(p-vec2(-.38,.24),p-vec2(-.38,.24))*.62);
out4(.17+.12*fall+.045*(fbm(p*2.4)-.5)+light*(.22+.58*fall)+g.y*.05*light,p);}`,
  };
  // oklch to screen colour
  const rgb = (L, C, h) => { const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180); const l = (L + .3963377774 * a + .2158037573 * b) ** 3, q = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * q + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * q - .3413193965 * s, -.0041960863 * l - .7034186147 * q + 1.707614701 * s].map((x) => { x = Math.max(0, Math.min(1, x)); return x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055; }); };
  // four stops, dark to bright; capped so text on top always reads
  const ramp = (dark, h, c) => (dark ? [[.120, .20], [.215, .32], [.345, .40], [.485, .36]] : [[.72, .42], [.825, .36], [.910, .22], [.985, .07]]).map(([L, k]) => rgb(L, c * k + .006, h));
  const host = document.querySelector(".desk"), cv = document.createElement("canvas"), gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl || !host) return null;
  cv.className = "flow"; host.append(cv); document.documentElement.dataset.flow = "1";
  const prog = {}; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const use = (k) => { let o = prog[k]; if (!o) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}"], [gl.FRAGMENT_SHADER, head + src[k]]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(k + " " + gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); o = prog[k] = { p, u: (n) => (o[n] ??= gl.getUniformLocation(p, n)) }; }
    gl.useProgram(o.p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return o; };
  const mouse = [0, 0], aim = [0, 0], taps = [0, 1, 2].map(() => [0, 0, 9, 0]); let T = 40, rate = 1, want = 1, speed = 1, q = 1, last = 0, raf = 0, hold = 0, states = [], slow = 0, seen = 0;
  const draw = (s, w, h, wave) => { const o = use(s.room); gl.viewport(0, 0, w, h); gl.uniform2f(o.u("r"), w, h); gl.uniform1f(o.u("T"), T); gl.uniform1f(o.u("lit"), s.dark ? 0 : 1); gl.uniform2f(o.u("m"), mouse[0], mouse[1]); gl.uniform4fv(o.u("P"), taps.flat()); s.ramp.forEach((c, i) => gl.uniform3fv(o.u("c" + i), c)); gl.uniform4fv(o.u("w"), wave); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const ASP = () => innerWidth / innerHeight;
  const size = () => { const k = Math.min(1, 1500 / innerWidth) * (devicePixelRatio > 1.5 ? 1 : .8) * q; cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k); };
  const paint = () => { states.forEach((s, i) => { const t = s.t, R = (ASP() * .5 + 1.1) * 1.5; draw(s, cv.width, cv.height, i === 0 || t >= 1 ? [0, 0, -1, 1] : [s.x, s.y, (1 - (1 - t) ** 2.2) * R + .02, .42]); }); };
  const frame = (now) => { raf = 0; const dt = Math.min((now - last) / 1000, .1); if (dt < .030) { raf = requestAnimationFrame(frame); return; } last = now;
    // slower machines get a softer picture, then a still one
    if (++seen > 20) { slow = slow * .94 + dt * .06; if (slow > .060 && seen > 60) { seen = 0; slow = 0; if (q > .45) { q *= .7; size(); } else want = 0; } }
    if (hold && now > hold) { hold = 0; want = 1; } rate += (want - rate) * Math.min(1, dt * 3.2); T += dt * rate * speed;
    for (const i of [0, 1]) mouse[i] += (aim[i] - mouse[i]) * Math.min(1, dt * 2.4); taps.forEach((t) => (t[2] += dt)); states.forEach((s) => (s.t = Math.min(1, s.t + dt / 1.25))); const top = states.findLastIndex((s) => s.t >= 1); if (top > 0) states.splice(0, top); paint();
    const moving = rate > .02 || want > 0 || states.length > 1 || taps.some((t) => t[3] && t[2] < 5); if (moving && !document.hidden) raf = requestAnimationFrame(frame); else if (hold) setTimeout(wake, Math.max(0, hold - now)); };
  const wake = () => { if (calm) { states = states.slice(-1); states.forEach((s) => (s.t = 1)); size(); paint(); return; } if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const toP = (x, y) => [(x - innerWidth / 2) / innerHeight, .5 - y / innerHeight];
  const now = () => { const st = getComputedStyle(document.documentElement), d = document.documentElement.dataset; return { room: "window", dark: d.theme === "dark", h: +(root.style.getPropertyValue("--h") || 232), c: +(root.style.getPropertyValue("--c") || st.getPropertyValue("--c") || .115) }; };
  let from = [0, 0]; const sync = () => { const n = now(), s = { ...n, ramp: ramp(n.dark, n.h, n.c), x: from[0], y: from[1], t: states.length ? 0 : 1 }; const l = states.at(-1); if (l && l.room === s.room && l.dark === s.dark && l.h === s.h && l.c === s.c) return; states.push(s); if (states.length > 4) states.shift(); wake(); };
  const pulse = (x, y, power = 1) => { if (calm) return; const [a, b] = toP(x, y); taps.sort((p, n) => n[2] - p[2]); taps[0].splice(0, 4, a, b, 0, power); if (!hold) want = 1; wake(); };
  addEventListener("pointerdown", (e) => { from = toP(e.clientX, e.clientY); if (!e.target.closest("button,a,input,textarea,.glass,.sheet")) pulse(e.clientX, e.clientY, 1); }, { passive: true });
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { aim[0] = e.clientX / innerWidth - .5; aim[1] = .5 - e.clientY / innerHeight; } }, { passive: true });
  addEventListener("resize", () => { size(); paint(); wake(); }); document.addEventListener("visibilitychange", wake);
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-room", "data-theme", "style"] });
  size(); sync();
  return { pulse, still: (ms = 1600) => { want = 0; hold = performance.now() + ms; wake(); }, pace: (n) => (speed = n), seek: (t) => { T = t; paint(); }, get info() { return { q, slow, rate, states: states.length, w: cv.width }; } };
})();
