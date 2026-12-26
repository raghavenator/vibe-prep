import type { Job } from '../lib/runner'

// The base URL arrives in the first message, because it depends on where the site is hosted.
let ready: Promise<any> | undefined

async function boot(base: string) {
  const { dotnet } = await import(/* @vite-ignore */ `${base}dotnet.js`)
  const { getAssemblyExports, getConfig } = await dotnet
    .withModuleConfig({
      onDownloadResourceProgress: (done: number, total: number) => postMessage({ type: 'progress', done, total }),
    })
    .create()
  const api = (await getAssemblyExports(getConfig().mainAssemblyName)).Runner
  postMessage({ type: 'progress', done: 1, total: 1 })
  api.Warm()
  return api
}

// addEventListener, not onmessage: dotnet.js sees a global onmessage and assumes it is one of its own threads, then hangs.
addEventListener('message', async (e: MessageEvent<{ base?: string; job?: Job }>) => {
  try {
    if (e.data.base) {
      ready = boot(e.data.base)
      await ready
      postMessage({ type: 'ready' })
      return
    }
    const api = await ready
    postMessage({ type: 'started' })
    const summary = api.Run(JSON.stringify(e.data.job), (r: string) => postMessage({ type: 'case', result: JSON.parse(r) }))
    postMessage({ type: 'done', summary: JSON.parse(summary) })
  } catch (err) {
    postMessage({ type: 'crash', message: String((err as Error)?.message ?? err) })
  }
})
