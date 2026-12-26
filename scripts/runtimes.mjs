// Puts the two language runtimes under public/rt/<name>-<id>/ so the browser can cache them forever.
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
const pyodide = `pyodide-${JSON.parse(readFileSync('node_modules/pyodide/package.json', 'utf8')).version}`

for (const dir of readdirSync(RT))
  if (dir !== csharp && dir !== pyodide) rmSync(`${RT}/${dir}`, { recursive: true, force: true })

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
writeFileSync('src/runtimes.json', JSON.stringify({ csharp, pyodide }, null, 2) + '\n')
