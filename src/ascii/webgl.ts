import { ramp } from './atlas.ts'
import type { Grid } from './grid.ts'
import { glslGlyph, glslScene, glslVertex } from './shaders.ts'
import type { FrameState, Renderer } from './types.ts'

function compile(gl: WebGL2RenderingContext, type: number, source: string, label: string): WebGLShader {
  const shader = gl.createShader(type)
  if (shader === null) throw new Error(`${label}: cannot create shader`)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? 'compile failed'
    gl.deleteShader(shader)
    throw new Error(`${label}: ${log}`)
  }
  return shader
}

function link(gl: WebGL2RenderingContext, fragment: string, label: string): WebGLProgram {
  const program = gl.createProgram()
  if (program === null) throw new Error(`${label}: cannot create program`)
  const vs = compile(gl, gl.VERTEX_SHADER, glslVertex, `${label} vertex`)
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragment, `${label} fragment`)
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`${label}: ${gl.getProgramInfoLog(program) ?? 'link failed'}`)
  }
  return program
}

function texture(gl: WebGL2RenderingContext): WebGLTexture {
  const created = gl.createTexture()
  if (created === null) throw new Error('cannot create texture')
  gl.bindTexture(gl.TEXTURE_2D, created)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return created
}

export async function createWebGl(canvas: HTMLCanvasElement, onLost: () => void): Promise<Renderer> {
  const context = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  })
  if (context === null) throw new Error('WebGL2 is not available')
  const gl: WebGL2RenderingContext = context
  let destroyed = false
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    if (!destroyed) onLost()
  })
  const scene = link(gl, glslScene, 'scene')
  const glyph = link(gl, glslGlyph, 'glyph')
  const sceneA = gl.getUniformLocation(scene, 'uA')
  const sceneB = gl.getUniformLocation(scene, 'uB')
  const sceneM0 = gl.getUniformLocation(scene, 'uM0')
  const sceneM1 = gl.getUniformLocation(scene, 'uM1')
  const sceneM2 = gl.getUniformLocation(scene, 'uM2')
  const glyphA = gl.getUniformLocation(glyph, 'uA')
  const glyphB = gl.getUniformLocation(glyph, 'uB')
  gl.useProgram(scene)
  gl.uniform1i(gl.getUniformLocation(scene, 'uScreens'), 2)
  gl.useProgram(glyph)
  gl.uniform1i(gl.getUniformLocation(glyph, 'uCells'), 0)
  gl.uniform1i(gl.getUniformLocation(glyph, 'uAtlas'), 1)
  const vao = gl.createVertexArray()
  const framebuffer = gl.createFramebuffer()
  gl.disable(gl.BLEND)
  gl.disable(gl.DEPTH_TEST)
  let grid: Grid | undefined
  let channelCount = 1
  let cells: WebGLTexture | undefined
  let atlasTexture: WebGLTexture | undefined
  let screensTexture: WebGLTexture | undefined
  function upload(source: HTMLCanvasElement): void {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
  }
  function setScreens(source: HTMLCanvasElement, count: number): void {
    if (screensTexture !== undefined) gl.deleteTexture(screensTexture)
    channelCount = count
    gl.activeTexture(gl.TEXTURE2)
    screensTexture = texture(gl)
    upload(source)
  }
  function configure(next: Grid, atlas: HTMLCanvasElement): void {
    if (cells !== undefined) gl.deleteTexture(cells)
    if (atlasTexture !== undefined) gl.deleteTexture(atlasTexture)
    grid = next
    canvas.width = next.width
    canvas.height = next.height
    gl.activeTexture(gl.TEXTURE0)
    cells = texture(gl)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, next.cols, next.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cells, 0)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer is incomplete')
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.activeTexture(gl.TEXTURE1)
    atlasTexture = texture(gl)
    upload(atlas)
  }
  function render(frame: FrameState): void {
    if (grid === undefined || cells === undefined || atlasTexture === undefined || screensTexture === undefined) return
    const c = frame.columns
    gl.bindVertexArray(vao)
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.viewport(0, 0, grid.cols, grid.rows)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(scene)
    gl.uniform4f(sceneA, grid.cols, grid.rows, grid.width / grid.height, frame.time)
    gl.uniform4f(sceneB, frame.pulse, frame.channel, channelCount, 0)
    gl.uniform4f(sceneM0, c[0] ?? 1, c[1] ?? 0, c[2] ?? 0, 0)
    gl.uniform4f(sceneM1, c[3] ?? 0, c[4] ?? 1, c[5] ?? 0, 0)
    gl.uniform4f(sceneM2, c[6] ?? 0, c[7] ?? 0, c[8] ?? 1, 0)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, screensTexture)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, grid.width, grid.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(glyph)
    gl.uniform4f(glyphA, grid.cols, grid.rows, grid.gw, grid.gh)
    gl.uniform4f(glyphB, grid.width, grid.height, ramp.length, frame.time)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, cells)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, atlasTexture)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  function destroy(): void {
    destroyed = true
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return { kind: 'webgl2', canvas, setScreens, configure, render, destroy }
}