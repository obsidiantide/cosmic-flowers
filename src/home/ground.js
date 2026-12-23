/* Backdrop shader: brushed steel or flat colour, with the seal outline as the wipe between scenes. */
import { RADII } from './logo.js'

const FRAG = `precision highp float;
uniform vec2 uRes, uMouse, uC; uniform vec3 uA, uB; uniform float uMa, uMb, uS, uRot;
uniform vec4 uSh; uniform vec3 uShR; uniform sampler2D uR;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float outline(vec2 p,float rot){ float a=atan(p.y,p.x)-rot; return texture2D(uR,vec2(a/6.2831853+.5,.5)).r*1.2; }
vec3 surf(vec3 c,float m,vec2 uv,vec2 px){
  float s=n(vec2(px.x*.006,px.y*.9))*.6+n(vec2(px.x*.02+9.,px.y*2.1))*.4;
  float x=uv.x+(s-.5)*.10-uMouse.x*.16;
  float b=exp(-pow((x-.04)*2.3,2.))*.95+exp(-pow((x-.62)*4.2,2.))*.42+exp(-pow((x+.66)*3.4,2.))*.35;
  vec3 st=c*(.80+.24*b)+(s-.5)*.085;
  float v=1.-.10*dot(uv,uv);
  return mix(c*v, st, m);
}
void main(){
  vec2 px=gl_FragCoord.xy; vec2 uv=(px-.5*uRes)/uRes.y; vec2 q=px/uRes.y*945.;
  vec3 col=surf(uA,uMa,uv,q);
  if(uS>.001){
    vec2 p=uv-uC; float r=length(p)/(outline(p,uRot)*uS); float w=1.5/uRes.y/uS;
    float in_=1.-smoothstep(1.-w,1.+w,r);
    float lip=smoothstep(.0,1.,1.-abs(r-.965)/.05)*(1.-smoothstep(1.2,2.4,uS));
    float sh=(1.-smoothstep(1.,1.16,r))*(1.-smoothstep(1.0,2.2,uS));
    vec3 b=surf(uB,uMb,uv,q); b+=lip*.16*dot(normalize(p),normalize(vec2(-.5,.8)));
    col=mix(col*(1.-.35*sh),b,in_);
  }
  if(uShR.x>.001){
    vec2 p=(uv-uSh.xy); p.y/=uSh.w; float r=length(p)/(outline(p,uShR.z)*uSh.z);
    col*=1.-uShR.x*(1.-smoothstep(1.-uShR.y,1.+uShR.y,r));
  }
  col+=(h(px)-.5)*.016;
  gl_FragColor=vec4(col,1.);
}`

export function createGround(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
  if (!gl) throw new Error('WebGL is not available')
  const sh = (t, s) => {
    const o = gl.createShader(t)
    gl.shaderSource(o, s)
    gl.compileShader(o)
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o))
    return o
  }
  const pr = gl.createProgram()
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'))
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(pr)
  gl.useProgram(pr)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.bindAttribLocation(pr, 0, 'p')
  gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0)

  // smooth the outline radii up to a power-of-two row so the edge stays clean at full-screen size
  const W = 1024
  const row = new Uint8Array(W * 4)
  for (let i = 0; i < W; i++) {
    const f = (i / W) * RADII.length
    const a = Math.floor(f), t = f - a, g = (k) => RADII[(k + RADII.length) % RADII.length]
    const c = g(a) + 0.5 * t * (g(a + 1) - g(a - 1) + t * (2 * g(a - 1) - 5 * g(a) + 4 * g(a + 1) - g(a + 2) + t * (3 * (g(a) - g(a + 1)) + g(a + 2) - g(a - 1))))
    row[i * 4] = Math.round((c / 1.2) * 255)
    row[i * 4 + 3] = 255
  }
  // 8 bit radii would show steps, so split into a float texture when possible
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  const fl = gl.getExtension('OES_texture_float') && gl.getExtension('OES_texture_float_linear')
  if (fl) {
    const F = new Float32Array(W * 4)
    for (let i = 0; i < W; i++) {
      const f = (i / W) * RADII.length, a = Math.floor(f), t = f - a, g = (k) => RADII[(k + RADII.length) % RADII.length]
      F[i * 4] = (g(a) + 0.5 * t * (g(a + 1) - g(a - 1) + t * (2 * g(a - 1) - 5 * g(a) + 4 * g(a + 1) - g(a + 2) + t * (3 * (g(a) - g(a + 1)) + g(a + 2) - g(a - 1))))) / 1.2
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, 1, 0, gl.RGBA, gl.FLOAT, F)
  } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, row)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  const U = {}
  for (const k of ['uRes', 'uMouse', 'uC', 'uA', 'uB', 'uMa', 'uMb', 'uS', 'uRot', 'uSh', 'uShR']) U[k] = gl.getUniformLocation(pr, k)
  let last = ''
  return {
    resize(w, h, d) {
      last = ''
      canvas.width = Math.round(w * d)
      canvas.height = Math.round(h * d)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(U.uRes, canvas.width, canvas.height)
    },
    setDetail(k) {
      const w = Math.round(canvas.width * k), h = Math.round(canvas.height * k)
      last = ''
      gl.viewport(0, 0, w, h)
      gl.uniform2f(U.uRes, w, h)
      canvas.style.transform = k < 1 ? `scale(${canvas.width / w}, ${canvas.height / h})` : ''
    },
    /** a/b: {c:[r,g,b], m:metal}; wipe: {s,x,y,rot}; shadow: {x,y,s,sy,k,blur,rot}; screen units are fractions of height */
    draw({ a, b, wipe, shadow, mouse }) {
      // nothing moved: keep the picture that is already there
      const metal = a.m || b.m
      const key = [...a.c, ...b.c, a.m, b.m, wipe.s, wipe.x, wipe.y, wipe.rot, metal ? mouse.x : 0, shadow.k && [shadow.x, shadow.y, shadow.s, shadow.sy, shadow.k, shadow.blur, shadow.rot]].map((v) => (typeof v === 'number' ? v.toFixed(4) : v)).join()
      if (key === last) return
      last = key
      gl.uniform3fv(U.uA, a.c)
      gl.uniform3fv(U.uB, b.c)
      gl.uniform1f(U.uMa, a.m)
      gl.uniform1f(U.uMb, b.m)
      gl.uniform1f(U.uS, wipe.s)
      gl.uniform2f(U.uC, wipe.x, wipe.y)
      gl.uniform1f(U.uRot, wipe.rot)
      gl.uniform2f(U.uMouse, mouse.x, mouse.y)
      gl.uniform4f(U.uSh, shadow.x, shadow.y, shadow.s, shadow.sy)
      gl.uniform3f(U.uShR, shadow.k, shadow.blur, shadow.rot)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
