// The picture: low sun through a window, with a tree moving outside it, drawn
// by one fragment shader and tinted by four colours (a ramp from dark to
// bright). Nothing here touches the DOM, so the landing page can use it too.

// Shared helpers and the uniforms every picture gets.
//   r  canvas size        T  time in seconds       m  pointer, -0.5 to 0.5
//   P  up to three rings that spread from a click: x, y, age, strength
//   c0..c3  the colour ramp, dark to bright
//   w  the colour change: x, y, how far it has spread, how soft its edge is
export const HEAD = `precision highp float;
uniform vec2 r;uniform float T,lit;uniform vec2 m;uniform vec4 P[3];uniform vec3 c0,c1,c2,c3;uniform vec4 w;
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
#define smoothstep ss
float h1(vec2 p){p=fract(p*vec2(127.31,311.77));p+=dot(p,p+34.53);return fract(p.x*p.y*95.43);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
vec2 at(){return (gl_FragCoord.xy-.5*r)/r.y;}
// A ring that spreads from a click and fades: x = height, y = how strong here.
vec2 ring(vec2 p,float speed,float freq,float wide){vec2 o=vec2(0);for(int i=0;i<3;i++){float a=P[i].z;if(P[i].w<=0.||a>5.)continue;float d=length(p-P[i].xy)-a*speed;float e=exp(-d*d/(wide*wide))*exp(-a*.9)*smoothstep(0.,.25,a)*P[i].w;o+=vec2(sin(d*freq)*e,e);}return o;}
// Brightness in, colour out. The new colour spreads from the click as a soft circle (w).
void out4(float v,vec2 p){v=max(v,0.);if(v>.66)v=.66+.34*(1.-exp(-(v-.66)/.34));vec3 c=v<.333?mix(c0,c1,v*3.):v<.666?mix(c1,c2,v*3.-1.):mix(c2,c3,v*3.-2.);c+=(h1(gl_FragCoord.xy+fract(T)*61.)-.5)/170.;float k=w.z<0.?1.:smoothstep(w.z,w.z-w.w,length(p-w.xy)+.10*(ns(p*3.+4.)-.5));gl_FragColor=vec4(c,k);}
`;

// Leaves: a grid of leaf shapes that sway, three layers deep.
const LEAVES = `float leaves(vec2 q,float seed,float soft,float dens){vec2 i=floor(q),f=q-i;float s=1.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),id=i+o+seed;float a=h1(id),b=h1(id+9.7);float keep=smoothstep(.0,.12,dens*1.15+.55*(ns(id*.23)-.5)-a);if(keep<=0.)continue;vec2 c=o+.2+.6*vec2(b,h1(id+3.3))-f;float an=2.5+1.9*(b-.5)+.30*sin(T*(.7+.5*a)+a*6.3+id.x*.5)+.10*sin(T*2.1+b*6.3);float C=cos(an),S=sin(an);vec2 l=mat2(C,-S,S,C)*c/(.74+.36*b);l.y+=.16*l.x*l.x*(b-.5)*2.;float d=abs(l.y)-.25*(1.-l.x*l.x)*(1.-.30*l.x);float k=smoothstep(soft,-soft,max(d,abs(l.x)-1.));s*=1.-k*keep;}return 1.-s;}
`;

// The window (panes and bars of light on the wall), the tree's shade, the sun's fall-off.
const MAIN = `void main(){vec2 p=at();vec2 g=ring(p,.55,9.,.30);vec2 q=mat2(.934,.357,-.23,.973)*(p+vec2(.10,-.02)-m*.035);q.x+=.28*q.y;
vec2 pane=vec2(.46,.40),u=q/pane+vec2(.5,.5);float far=smoothstep(-.9,.9,p.x-p.y*.6);float e=.030+.055*far;vec2 c=abs(fract(u)-.5);vec2 half_=vec2(.472,.466);float bars=smoothstep(half_.x+e,half_.x-e,c.x)*smoothstep(half_.y+e,half_.y-e,c.y);float frame=smoothstep(1.53,1.46,abs(u.x-.5-.0))*smoothstep(2.05,1.95,abs(u.y-.5));
vec2 wind=.030*vec2(sin(T*.45+q.y*1.6)+.5*sin(T*.83+q.x*2.2),.6*sin(T*.37+q.x*1.3))+g.x*.05;
float dens=.16+.62*smoothstep(-.25,.75,q.x*.85+q.y*.55+.18)+.22*smoothstep(-.35,-.9,q.x);
float L1=leaves((q+wind)*6.4,3.,.24+.14*far,dens),L2=leaves((q+wind*1.6)*9.5+4.,21.,.22+.14*far,dens),L3=leaves((q+wind*.6)*4.1+9.,47.,.46,dens*.9);float bough=1.-smoothstep(.0,.055,abs(q.y-.30+.42*(q.x-.2)-.07*sin(q.x*4.+T*.4)-wind.y));float shade=1.-(1.-.66*L1)*(1.-.60*L2)*(1.-.45*L3)*(1.-.45*bough*smoothstep(-.1,.3,q.x));
float light=bars*frame*(1.-shade);float fall=exp(-dot(p-vec2(-.38,.24),p-vec2(-.38,.24))*.62);
out4(.17+.12*fall+.045*(fbm(p*2.4)-.5)+light*(.22+.58*fall)+g.y*.05*light,p);}`;

export const FRAGMENT = HEAD + LEAVES + MAIN;
export const VERTEX = "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}";

// OKLCH to screen colour (0 to 1 per channel).
export function oklchToRgb(L, C, hue) {
  const a = C * Math.cos((hue * Math.PI) / 180);
  const b = C * Math.sin((hue * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((x) => {
    x = Math.max(0, Math.min(1, x));
    return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
  });
}

// Four stops, dark to bright, in the resume's colour. Capped so text on top always reads.
const STOPS = {
  dark: [[0.12, 0.2], [0.215, 0.32], [0.345, 0.4], [0.485, 0.36]],
  light: [[0.72, 0.42], [0.825, 0.36], [0.91, 0.22], [0.985, 0.07]],
};
export const ramp = (dark, h, c) => STOPS[dark ? "dark" : "light"].map(([L, k]) => oklchToRgb(L, c * k + 0.006, h));
