import { packed, type Amounts } from './colour';
import { histogram, makeLut, MIX, type Tones } from './grade';
import type { Photo } from './photo';

/** one picture to draw: the edits, the crop, and which part of the crop is in view */
export interface Scene extends Tones, Amounts {
  sharpness: number;
  clarity: number;
  grain: number;
  vignette: number;
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  /** 1 is the photo in colour, 0 is black and white */
  colour: number;
}
export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const WHOLE: View = { x: 0, y: 0, w: 1, h: 1 };

const VERTEX = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

// sizes are in units: 1334 along the longest side of the crop. so what you see is what is saved
const FRAGMENT = `#version 300 es
precision highp float;precision highp int;
uniform sampler2D photo,lut;uniform vec2 outSize,full,middle,size;uniform vec4 view,hue[4];uniform vec3 mixw;
uniform int turn;uniform float angle,lod,px,sharp,clarity,grain,vignette,colour;out vec4 o;
vec2 at(vec2 p){vec2 d=(p-.5)*size;float c=cos(angle),s=sin(angle);vec2 q=(middle+vec2(c*d.x-s*d.y,s*d.x+c*d.y))/full;
 return turn==0?q:turn==1?vec2(q.y,1.-q.x):turn==2?1.-q:vec2(1.-q.y,q.x);}
float tone(vec2 p,float l){vec3 c=textureLod(photo,at(p),l).rgb;float g=dot(c,mixw),strength=length(c-(c.r+c.g+c.b)/3.);
 for(int n=0;n<4;n++){float a=dot(c,hue[n].xyz);g+=hue[n].w*max(a,0.)*smoothstep(0.,.8,a/(strength+.000004));}
 g=clamp(g,0.,1.)*255.;int i=int(g);return mix(texelFetch(lut,ivec2(i,0),0).r,texelFetch(lut,ivec2(min(i+1,255),0),0).r,g-float(i));}
float hash(vec2 p){uvec2 q=uvec2(ivec2(p)+32768);uint n=q.x*1597334677u^q.y*3812015801u;n=(n^(n>>15))*2246822519u;n^=n>>13;return float(n&0xffffffu)/16777215.;}
float speck(vec2 p){return(hash(p)+hash(p+971.)+hash(p+1733.)-1.5)*2.;}
float noise(vec2 p){vec2 i=floor(p),f=p-i;return mix(mix(speck(i),speck(i+vec2(1,0)),f.x),mix(speck(i+vec2(0,1)),speck(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=view.xy+vec2(gl_FragCoord.x,outSize.y-gl_FragCoord.y)/outSize*view.zw;
 vec3 raw=colour>0.?textureLod(photo,at(p),lod).rgb:vec3(0);
 vec2 unit=vec2(max(size.x,size.y)/1334.)/size;float v=tone(p,lod);
 vec2 t=unit*1.2;float near=(tone(p+vec2(t.x,0),lod)+tone(p-vec2(t.x,0),lod)+tone(p+vec2(0,t.y),lod)+tone(p-vec2(0,t.y),lod))*.25,crisp=v-near;
 if(clarity!=0.){float l=max(lod,log2(20.*px)),far=0.;vec2 r=unit*34.;
  far+=tone(p+r*vec2(1,0),l)+tone(p-r*vec2(1,0),l)+tone(p+r*vec2(0,1),l)+tone(p-r*vec2(0,1),l);
  r*=.62;far+=tone(p+r,l)+tone(p-r,l)+tone(p+r*vec2(1,-1),l)+tone(p-r*vec2(1,-1),l);
  v+=clarity*(v-far*.125)*(1.-pow(abs(v*2.-1.),3.));}
 v+=sharp*crisp;vec2 e=(p-.5)*2.;v*=max(1.-vignette*dot(e,e)*.5,0.);
 v+=grain*noise(p/unit*.5);o=vec4(mix(vec3(clamp(v,0.,1.)),raw,colour),1);}`;

const NAMES = [
  'photo',
  'lut',
  'outSize',
  'full',
  'middle',
  'size',
  'view',
  'hue',
  'mixw',
  'turn',
  'angle',
  'lod',
  'px',
  'sharp',
  'clarity',
  'grain',
  'vignette',
  'colour',
] as const;

/** draws one photo, only when asked */
export class Renderer {
  readonly maxEdge: number;
  private gl: WebGL2RenderingContext;
  private u!: Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
  private texture: WebGLTexture | null = null;
  private hist: Float64Array = new Float64Array(256);
  private pw = 1;
  private ph = 1;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
    if (!gl) throw new Error('no webgl2');
    this.gl = gl;
    this.maxEdge = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
    this.start();
  }

  /** also called again when the browser takes the graphics chip away and gives it back */
  start(): void {
    const gl = this.gl,
      p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(`shader: ${gl.getProgramInfoLog(p)}`);
    gl.useProgram(p);
    this.u = Object.fromEntries(NAMES.map(n => [n, gl.getUniformLocation(p, n)])) as typeof this.u;
    gl.bindVertexArray(gl.createVertexArray());
    gl.uniform1i(this.u.photo, 0);
    gl.uniform1i(this.u.lut, 1);
    gl.uniform3f(this.u.mixw, MIX[0] / 100, MIX[1] / 100, MIX[2] / 100);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.texture = null;
  }

  load(photo: Photo): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.deleteTexture(this.texture);
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo.full!);
    gl.generateMipmap(gl.TEXTURE_2D);
    photo.full!.close();
    photo.full = null;
    this.hist = histogram(photo.px);
    this.pw = photo.w;
    this.ph = photo.h;
  }

  draw(s: Scene, turn: number, view: View, w: number, h: number): void {
    const gl = this.gl,
      u = this.u,
      c = this.canvas,
      scale = (s.w * view.w) / w;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 256, 1, 0, gl.RED, gl.FLOAT, makeLut(this.hist, s));
    gl.uniform2f(u.outSize, w, h);
    if (turn % 2) gl.uniform2f(u.full, this.ph, this.pw);
    else gl.uniform2f(u.full, this.pw, this.ph);
    gl.uniform2f(u.middle, s.x, s.y);
    gl.uniform2f(u.size, s.w, s.h);
    gl.uniform4f(u.view, view.x, view.y, view.w, view.h);
    gl.uniform4fv(u.hue, packed(s));
    gl.uniform1i(u.turn, turn);
    gl.uniform1f(u.angle, s.angle);
    gl.uniform1f(u.lod, Math.max(0, Math.log2(scale)));
    gl.uniform1f(u.px, Math.max(s.w, s.h) / 1334);
    gl.uniform1f(u.sharp, s.sharpness * 0.015);
    gl.uniform1f(u.clarity, s.clarity * 0.009);
    gl.uniform1f(u.grain, s.grain * 0.0006);
    gl.uniform1f(u.vignette, s.vignette / 100);
    gl.uniform1f(u.colour, s.colour);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
