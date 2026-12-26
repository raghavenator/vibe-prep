// Puts the three language runtimes under public/rt/<name>-<id>/ so the browser can cache them forever.
// The C# runner is only rebuilt when its source changes.
import { createHash } from 'node:crypto'
import { execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'

const RT = 'public/rt'
mkdirSync(RT, { recursive: true })

const hash = createHash('sha256')
for (const f of ['csharp-runner/Program.cs', 'csharp-runner/CSharpRunner.csproj'])
  hash.update(readFileSync(f, 'utf8').replace(/\r\n/g, '\n'))
const csharp = `csharp-${hash.digest('hex').slice(0, 10)}`
// Python 2: PyPy.js. Raise the last number when the module list below changes.
const pypyjs = `pypyjs-${JSON.parse(readFileSync('node_modules/pypyjs/package.json', 'utf8')).version}-1`
const pyodide = `pyodide-${JSON.parse(readFileSync('node_modules/pyodide/package.json', 'utf8')).version}`

for (const dir of readdirSync(RT))
  if (![csharp, pyodide, pypyjs].includes(dir)) rmSync(`${RT}/${dir}`, { recursive: true, force: true })

if (!existsSync(`${RT}/${csharp}`)) {
  console.log('Building the C# runner…')
  rmSync('.runner-out', { recursive: true, force: true })
  execSync('dotnet publish csharp-runner -c Release -o .runner-out -v quiet -clp:ErrorsOnly', { stdio: 'inherit' })
  cpSync('.runner-out/wwwroot/_framework', `${RT}/${csharp}`, { recursive: true })
}
if (!existsSync(`${RT}/${pyodide}`)) {
  mkdirSync(`${RT}/${pyodide}`)
  for (const f of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'])
    if (existsSync(`node_modules/pyodide/${f}`)) cpSync(`node_modules/pyodide/${f}`, `${RT}/${pyodide}/${f}`)
}
if (!existsSync(`${RT}/${pypyjs}`)) {
  const lib = 'node_modules/pypyjs/lib', out = `${RT}/${pypyjs}`
  mkdirSync(`${out}/modules`, { recursive: true })
  for (const f of ['pypyjs.js', 'FunctionPromise.js', 'pypyjs.vm.js', 'pypyjs.vm.js.zmem']) cpSync(`${lib}/${f}`, `${out}/${f}`)
  // The package fetches its library file by file. Bundle the useful part into the index instead, so it is one request and works offline.
  const index = JSON.parse(readFileSync(`${lib}/modules/index.json`, 'utf8'))
  const skip = new Set(['doctest', 'unittest', 'pdb', 'inspect', 'cPickle', 'ssl', 'socket', 'test'])
  const modules = {}, preload = {}
  const add = (name) => {
    while (name && !index.modules[name]) name = name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : ''
    if (!name || modules[name] || skip.has(name.split('.')[0])) return
    const m = (modules[name] = index.modules[name])
    if (m.file) preload[name] = index.preload[name] ?? readFileSync(`${lib}/modules/${m.file}`, 'utf8')
    for (const dep of m.imports ?? []) add(dep)
    if (m.dir) add(`${name}.__init__`)
    if (name.includes('.')) add(name.slice(0, name.lastIndexOf('.')))
  }
  for (const name of Object.keys(index.preload)) add(name)
  'contextlib collections heapq itertools functools bisect math string re random json operator copy Queue StringIO cStringIO fractions decimal datetime time array textwrap pprint base64'.split(' ').forEach(add)
  // PyPy.js has no threading, but Queue imports it. With a single thread, locks have nothing to do.
  modules.threading = { file: 'threading.py', imports: [] }
  preload.threading = 'class Lock(object):\n    def __init__(self, lock=None): pass\n    def acquire(self, *a): return True\n    def release(self): pass\n    def notify(self): pass\n    notify_all = notify\n    def wait(self, *a): raise RuntimeError("waiting forever: the queue is empty or full")\n    def __enter__(self): return self\n    def __exit__(self, *a): pass\nRLock = Condition = Lock\nclass local(object): pass\n_main = local()\ndef currentThread(): return _main\ncurrent_thread = currentThread\n'
  writeFileSync(`${out}/modules/index.json`, JSON.stringify({ modules, preload }))
}
writeFileSync('src/runtimes.json', JSON.stringify({ csharp, pyodide, pypyjs }, null, 2) + '\n')
