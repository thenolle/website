import { ramp } from './atlas.ts'
import type { Grid } from './grid.ts'
import { glyphWgsl, sceneWgsl } from './shaders.ts'
import type { FrameState, Renderer } from './types.ts'

export async function createWebGpu(canvas: HTMLCanvasElement, onLost: () => void): Promise<Renderer> {
  if (!('gpu' in navigator)) throw new Error('WebGPU is not available')
  const adapter = await navigator.gpu.requestAdapter()
  if (adapter === null) throw new Error('No WebGPU adapter')
  const device = await adapter.requestDevice()
  const context = canvas.getContext('webgpu')
  if (context === null) throw new Error('WebGPU canvas context is unavailable')
  const format = navigator.gpu.getPreferredCanvasFormat()
  context.configure({ device, format, alphaMode: 'premultiplied' })
  let destroyed = false
  void device.lost.then(() => {
    if (!destroyed) onLost()
  })
  device.addEventListener('uncapturederror', (event) => {
    console.warn('[ascii] WebGPU error', (event as GPUUncapturedErrorEvent).error.message)
  })
  async function compile(code: string, label: string): Promise<GPUShaderModule> {
    const module = device.createShaderModule({ code, label })
    const info = await module.getCompilationInfo()
    const failure = info.messages.find((message) => message.type === 'error')
    if (failure !== undefined) throw new Error(`${label} shader, line ${failure.lineNum}: ${failure.message}`)
    return module
  }
  const sceneModule = await compile(sceneWgsl, 'scene')
  const glyphModule = await compile(glyphWgsl, 'glyph')
  const scenePipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module: sceneModule, entryPoint: 'vs' },
    fragment: { module: sceneModule, entryPoint: 'fs', targets: [{ format: 'rgba8unorm' }] },
    primitive: { topology: 'triangle-list' }
  })
  const glyphPipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module: glyphModule, entryPoint: 'vs' },
    fragment: { module: glyphModule, entryPoint: 'fs', targets: [{ format }] },
    primitive: { topology: 'triangle-list' }
  })
  const sceneUniform = device.createBuffer({ size: 80, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const glyphUniform = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const sceneData = new Float32Array(20)
  const glyphData = new Float32Array(8)
  let grid: Grid | undefined
  let channelCount = 1
  let screensTexture: GPUTexture | undefined
  let cellTexture: GPUTexture | undefined
  let atlasTexture: GPUTexture | undefined
  let cellView: GPUTextureView | undefined
  let sceneBind: GPUBindGroup | undefined
  let glyphBind: GPUBindGroup | undefined
  function setScreens(source: HTMLCanvasElement, count: number): void {
    screensTexture?.destroy()
    channelCount = count
    screensTexture = device.createTexture({
      size: [source.width, source.height],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
    })
    device.queue.copyExternalImageToTexture({ source }, { texture: screensTexture }, [source.width, source.height])
    sceneBind = device.createBindGroup({
      layout: scenePipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: sceneUniform } },
        { binding: 1, resource: screensTexture.createView() }
      ]
    })
  }
  function configure(next: Grid, atlas: HTMLCanvasElement): void {
    cellTexture?.destroy()
    atlasTexture?.destroy()
    grid = next
    canvas.width = next.width
    canvas.height = next.height
    cellTexture = device.createTexture({
      size: [next.cols, next.rows],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    })
    atlasTexture = device.createTexture({
      size: [atlas.width, atlas.height],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
    })
    device.queue.copyExternalImageToTexture({ source: atlas }, { texture: atlasTexture }, [atlas.width, atlas.height])
    cellView = cellTexture.createView()
    glyphBind = device.createBindGroup({
      layout: glyphPipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: glyphUniform } },
        { binding: 1, resource: cellView },
        { binding: 2, resource: atlasTexture.createView() }
      ]
    })
    glyphData.set([next.cols, next.rows, next.gw, next.gh, next.width, next.height, ramp.length, 0])
    device.queue.writeBuffer(glyphUniform, 0, glyphData)
  }
  function render(frame: FrameState): void {
    if (grid === undefined || cellView === undefined || glyphBind === undefined || sceneBind === undefined) return
    const c = frame.columns
    sceneData.set([
      grid.cols, grid.rows, grid.width / grid.height, frame.time,
      frame.pulse, frame.channel, channelCount, 0,
      c[0] ?? 1, c[1] ?? 0, c[2] ?? 0, 0,
      c[3] ?? 0, c[4] ?? 1, c[5] ?? 0, 0,
      c[6] ?? 0, c[7] ?? 0, c[8] ?? 1, 0
    ])
    device.queue.writeBuffer(sceneUniform, 0, sceneData)
    const encoder = device.createCommandEncoder()
    const first = encoder.beginRenderPass({ colorAttachments: [{ view: cellView, clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }] })
    first.setPipeline(scenePipeline)
    first.setBindGroup(0, sceneBind)
    first.draw(3)
    first.end()
    const second = encoder.beginRenderPass({ colorAttachments: [{ view: context!.getCurrentTexture().createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }] })
    second.setPipeline(glyphPipeline)
    second.setBindGroup(0, glyphBind)
    second.draw(3)
    second.end()
    device.queue.submit([encoder.finish()])
  }
  function destroy(): void {
    destroyed = true
    screensTexture?.destroy()
    cellTexture?.destroy()
    atlasTexture?.destroy()
    sceneUniform.destroy()
    glyphUniform.destroy()
    context!.unconfigure()
    device.destroy()
  }
  return { kind: 'webgpu', canvas, setScreens, configure, render, destroy }
}