// O FUNDO da tela `resumo`: um campo de 0 a 1 (manchas e faixas que respiram) passado por uma escala de cor, como imagem
// de calor. Todo movimento é seno de um número inteiro de voltas em 5 s: o fim emenda no começo.
import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3 } from "three";
import { PONTOS, rgbDe, type TintasDoResumo } from "./conta";
import { desenhista } from "./desenhista";

/** Os desenhos de fundo, pelo nome que a tela aceita. */
export const FUNDOS = { lentes: 1, mancha: 2, manchas: 3, faixas: 4, cantos: 5, onda: 6, aneis: 7 } as const;
export type FundoDoResumo = keyof typeof FUNDOS;
const FRAG = `precision highp float; uniform float t; uniform int modo; varying vec2 vUv;
uniform vec3 um[12]; uniform vec3 dois[12]; uniform float pontos[12]; uniform vec2 quadro;
vec3 lima(float v){ v=clamp(v,0.,1.); vec3 c=um[0]; for(int i=1;i<12;i++) c=mix(c,um[i],smoothstep(pontos[i-1],pontos[i],v)); return c; }
vec3 lilas(float v){ v=clamp(v,0.,1.); vec3 c=dois[0]; for(int i=1;i<12;i++) c=mix(c,dois[i],smoothstep(pontos[i-1],pontos[i],v)); return c; }
const float W=1.2566371;
vec2 ond(vec2 p,float a){ // o respiro: empurra o ponto sem repetir o desenho
  return p+a*vec2(sin(p.y/150.+W*t)+.6*sin(p.y/83.-W*t+1.7)+.5*sin(p.x/210.+W*t+.6), sin(p.x/170.-W*t+.9)+.6*sin(p.x/97.+W*t+2.1)+.5*cos(p.y/190.+W*t)); }
float mancha(vec2 p,vec2 c,vec2 r,float g){ p-=c; float s=sin(g),k=cos(g); p=vec2(k*p.x+s*p.y,-s*p.x+k*p.y)/r; return length(p); }
float cai(float d){ return 1.2-.7*pow(d,1.6); } // cheio no meio, .5 na beira do raio, some em 1,4 raio
float junta(float a,float b){ float k=.16; float h=clamp(.5+.5*(a-b)/k,0.,1.); return mix(b,a,h)+k*h*(1.-h); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
float capsula(vec2 p,vec2 c,float r,float m){ p-=c; p.y-=clamp(p.y,-m,m); return length(p)-r; }
float acaso(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 p=vec2(vUv.x*1080.,(1.-vUv.y)*1350.); // o desenho mora em 1080 x 1350; outro quadro estica o meio e guarda os cantos
  float alto=quadro.y*1080./quadro.x; float py=(1.-vUv.y)*alto; p.y=alto<1350.?(1.-vUv.y)*1350.:py-(alto-1350.)*smoothstep(0.,1.,py/alto); vec3 c; float v=0.;
  if(modo==1){
    for(int i=0;i<2;i++){ vec2 q=p; if(i==1) q.y=1350.-q.y; float s=i==0?0.:3.14159; float u=abs(q.x-540.)/540.;
      vec2 o=ond(q,4.); float y=o.y-(58.+6.*sin(W*t+s))+52.*u*u; float ab=.885-.44*u*u+.02*sin(W*t+q.x/160.);
      float a=y>0.?ab-.36*pow(y/58.,1.9):ab-.26*pow(-y/58.,1.3); a=max(a,.40*smoothstep(.0,1.,u)*exp(-pow(q.y/165.,2.)));
      float g=.64*(.74+.26*cos(W*t+s))*exp(-pow((q.x-560.-30.*sin(W*t+s))/185.,2.)-pow((q.y-226.-u*u*40.)/33.,2.)); v=max(v,max(a,max(g,.17*exp(-pow((q.y-215.)/70.,2.)-u*u*3.)))); }
    c=lima(v); }
  else if(modo==2){ vec2 o=ond(p,10.);
    float a=cai(mancha(o,vec2(610.,60.),vec2(465.,98.),.12)); float b=cai(mancha(o,vec2(430.+22.*sin(W*t),136.+6.*cos(W*t)),vec2(235.,62.),-.02));
    v=junta(a,b); v=max(v,.40*exp(-pow(length((o-vec2(60.,30.))/vec2(330.,190.)),2.))); float k=.29*exp(-pow(length((p-vec2(1110.,1120.))/vec2(270.,300.)),2.)); k=max(k,.29*exp(-pow(length((p-vec2(-20.,1330.))/vec2(330.,240.)),2.))); v=max(v,k); c=lima(v); }
  else if(modo==3){ vec2 o=ond(p,15.);
    float a=cai(mancha(o,vec2(20.,350.+16.*sin(W*t)),vec2(262.,172.),.50)); float b=cai(mancha(o,vec2(1050.,470.),vec2(300.,142.),.62)); float d=cai(mancha(o,vec2(650.+40.*sin(W*t+1.),-6.),vec2(320.,86.),-.17));
    v=junta(junta(a,b),d); float k=max(.36*exp(-pow(length((o-vec2(930.,190.))/vec2(300.,120.)),2.)),.36*exp(-pow(length((o-vec2(190.,60.))/vec2(230.,110.)),2.))); v=max(max(v,k),.14*smoothstep(950.,1330.,p.y)); c=lilas(v); }
  else if(modo==4){ vec2 o=ond(p,10.);
    float a=abs(length(o-vec2(1165.,-285.))-398.); float b=abs(length(o-vec2(-85.,1640.))-360.); v=max(1.12-.0044*a,1.12-.0046*b); c=lima(v); }
  else if(modo==5){ vec2 o=ond(p,11.);
    float a=abs(length(o-vec2(-10.,-205.))-306.); float b=abs(length(o-vec2(1215.,1735.))-425.); v=max(1.12-.0053*a,1.12-.0053*b); c=lilas(v); }
  else if(modo==6){ vec2 o=ond(p,11.);
    float a=cai(mancha(o,vec2(520.,48.),vec2(560.,112.),-.07)); float b=cai(mancha(o,vec2(640.+24.*sin(W*t),158.),vec2(330.,56.),.05));
    v=junta(a,b); float k=.42*exp(-pow(length((p-vec2(-10.,1200.))/vec2(210.,280.)),2.)); k=max(k,.42*exp(-pow(length((p-vec2(1130.,1280.))/vec2(310.,280.)),2.))); v=max(v,k); c=lilas(v); }
  else { vec2 o=p+vec2(26.*sin(p.y/175.+W*t)+15.*sin(p.y/92.-W*t+1.2),0.); float lado=p.x<540.?1.:-1.; float u=smoothstep(0.,260.,abs(p.x-540.));
    vec2 q=o-vec2(540.,clamp(o.y,120.,918.)); float d=length(q)-234.;
    float meio=200.+u*lado*(26.*sin(W*t-1.9)+14.*sin(p.y/260.+W*t)); float larg=120.+u*(18.*sin(p.y/310.-W*t+lado));
    float z=abs(d-meio)/larg; v=(.90+u*.09*sin(p.y/240.+W*t+lado*1.4))-.54*pow(z,1.3); float fora=smoothstep(.2,1.,(d-meio)/larg); v=max(v,fora*(.26+.17*sin(d/42.+p.y/300.-W*t)));
    v=max(v,.45*smoothstep(135.,-8.,p.y)*(1.-.5*u));
    c=dois[0]; c=lilas(v); c*=mix(1.,.12,(alto>1700.?smoothstep(760.,900.,p.y):smoothstep(960.,1120.,p.y)));  }
  c+=(acaso(gl_FragCoord.xy+floor(t*30.))-.5)*.014; gl_FragColor=vec4(c,1.); }`;

let feito: { cena: Scene; tinta: ShaderMaterial; olho: OrthographicCamera } | null = null;
const montar = () => {
  if (feito) return feito;
  const vazias = () => PONTOS.map(() => new Vector3());
  const tinta = new ShaderMaterial({ uniforms: { t: { value: 0 }, modo: { value: 1 }, quadro: { value: new Vector2(1080, 1350) }, um: { value: vazias() }, dois: { value: vazias() }, pontos: { value: PONTOS } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: FRAG, depthTest: false });
  const cena = new Scene();
  const folha = new Mesh(new PlaneGeometry(2, 2), tinta);
  folha.frustumCulled = false;
  cena.add(folha);
  return (feito = { cena, tinta, olho: new OrthographicCamera(-1, 1, 1, -1, 0, 1) });
};
export const pintarFundo = (x: CanvasRenderingContext2D, fundo: FundoDoResumo, t: number, k: TintasDoResumo, largura: number, altura: number) => {
  const { cena, tinta, olho } = montar();
  const u = tinta.uniforms;
  u.t.value = t;
  u.modo.value = FUNDOS[fundo];
  u.quadro.value.set(largura, altura);
  k.escalas[0].forEach((cor, i) => u.um.value[i].set(...rgbDe(cor)));
  k.escalas[1].forEach((cor, i) => u.dois.value[i].set(...rgbDe(cor)));
  const r = desenhista(x.canvas.width, x.canvas.height);
  r.render(cena, olho);
  x.drawImage(r.domElement, 0, 0);
};
