// Build with npm run build. Only the story entry and its declared delivery
// assets ship. The source tree, dev capture server and workshop stay private.
import assert from 'node:assert/strict'
import {readFile, writeFile, mkdir, readdir, lstat} from 'node:fs/promises'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {zipSync,unzipSync} from 'three/addons/libs/fflate.module.js'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const src = join(root,'game')
const dist = join(root,'dist')
const site = join(dist,'site')
const text = path => readFile(path,'utf8')
const mime = {glb:'model/gltf-binary',png:'image/png',mp3:'audio/mpeg'}
const names = [
  'cabin.glb','alone.mp3','thread.mp3','cabin.mp3','azra-lite.glb','wick.glb','instrument.glb','studio.glb','cyclorama.png',
  'heart.mp3','home.mp3','leap.mp3','listen.mp3','rescue.mp3','taps.mp3'
]
const files = new Map()
const referenced = new Set()
const privatePath = /(?:\/Users\/|\/Volumes\/|file:\/\/|audio-private\/|sediment:\/\/|\.env\b|\/expose\/)/
for(const name of names){
  const path = join(src,'assets',name)
  assert.ok((await lstat(path)).isFile(), 'Missing or linked file: '+name)
  const bytes = await readFile(path)
  assert.ok(bytes.length, 'Empty runtime file: '+name)
  const type = mime[name.split('.').pop()]
  assert.ok(type)
  if(type === mime.glb){
    assert.equal(bytes.toString('ascii',0,4),'glTF')
    assert.equal(bytes.readUInt32LE(8),bytes.length)
    const meta=bytes.toString('utf8',20,20+bytes.readUInt32LE(12))
    assert.doesNotMatch(meta,privatePath)
    const model=JSON.parse(meta)
    for(const item of [...model.buffers,...(model.images||[])]){
      assert.ok(!item.uri || item.uri.startsWith('data:'),name+' must be self-contained')
    }
  }
  files.set(name,{bytes,type})
}

// Rewrite only the game's own asset expressions. This leaves fetch, Three
// loaders, recording URLs and imports from other packages entirely alone.
const plugin = {
  name:'azra-assets',
  setup(p){
    p.onLoad({filter:/[/\\]game[/\\][^/\\]+\.mjs$/},async ({path})=>{
      const source=await text(path)
      const contents=source
        .replace(/['"]\/game\/assets\/['"]\s*\+\s*(\w+)\s*\+\s*['"]\.mp3['"]/g,(_,id)=>{
          for(const name of names)if(name.endsWith('.mp3')&&source.includes(name.slice(0,-4)))referenced.add(name)
          return '__azraAsset('+id+'+".mp3")'
        })
        .replace(/['"]\/game\/assets\/([\w.-]+)['"]/g,(_,name)=>{
          assert.ok(files.has(name),'Declare new runtime asset in tools/pack.mjs: '+name)
          referenced.add(name)
          return '__azraAsset('+JSON.stringify(name)+')'
        })
      assert.doesNotMatch(contents,/\/game\/assets\//,'Unresolved asset expression in '+path)
      return {contents,loader:'js'}
    })
  }
}
const result=await build({
  absWorkingDir:root,entryPoints:['game/story.mjs'],bundle:true,format:'esm',
  platform:'browser',target:['chrome110','safari16.4'],minify:true,
  sourcemap:false,legalComments:'inline',write:false,metafile:true,plugins:[plugin]
})
assert.equal(result.outputFiles.length,1)
assert.equal(Object.values(result.metafile.outputs)[0].imports.length,0)
for(const name of names)assert.ok(referenced.has(name),'Unused release asset: '+name)
for(const p of Object.keys(result.metafile.inputs)){
  assert.match(p,/^(game\/[^/]+\.mjs|node_modules\/three\/.+)$/)
  assert.doesNotMatch(p,/game\/main\.mjs|\.test\.mjs/)
}
const bundle=result.outputFiles[0].text
const projectLicense=await text(join(root,'LICENSE'))
const license=await text(join(root,'node_modules/three/LICENSE'))
const css=await text(join(src,'stage.css'))
const template=await text(join(src,'index.html'))
assert.doesNotMatch(css,/@import|url\(\s*(?!['"]?data:)|<\/style/i)
assert.doesNotMatch(bundle,/<\/script/i)
assert.doesNotMatch(bundle,privatePath)
assert.ok(bundle.includes('__azraAsset('))

// A narrow resolver used only by the build-injected calls. Each offline
// resource is decoded just once, in base64-aligned chunks. Discard its DOM
// payload immediately. The object URLs live for the document's lifetime.
function assets(types,doc){
  const opened=new Map()
  return name=>{
    if(!Object.hasOwn(types,name))throw new Error('Undeclared asset: '+name)
    if(!doc)return './assets/'+name
    if(opened.has(name))return opened.get(name)
    const tag=doc.getElementById('azra-'+name)
    if(!tag)throw new Error('Missing embedded asset: '+name)
    const encoded=tag.textContent
    const chunks=[]
    for(let i=0;i<encoded.length;i+=65536){
      const binary=atob(encoded.slice(i,i+65536))
      const data=new Uint8Array(binary.length)
      for(let j=0;j<binary.length;j++)data[j]=binary.charCodeAt(j)
      chunks.push(data)
    }
    const url=URL.createObjectURL(new Blob(chunks,{type:types[name]}))
    opened.set(name,url)
    tag.remove()
    return url
  }
}
const types=Object.fromEntries([...files].map(([name,f])=>[name,f.type]))
const code=offline=>'/*! AZRA\n'+projectLicense+'*/\n/*! Three.js\n'+license+'*/\nconst __azraAsset=('+assets.toString()+')('+
  JSON.stringify(types)+','+(offline?'document':'null')+');\n'+bundle

const page=template
  .replace(/<script\b[^>]*type=["']importmap["'][^>]*>[\s\S]*?<\/script>/i,'')
  .replace(/<link\b[^>]*href=["']\/game\/stage\.css["'][^>]*>/i,()=>'<style>'+css+'</style>')
  .replace(/<script\b[^>]*type=["']module["'][^>]*>[\s\S]*?<\/script>/i,'<!-- AZRA ENTRY -->')
assert.ok(page.includes('<!-- AZRA ENTRY -->') && page.includes('<style>'))
assert.doesNotMatch(page,/<script|\/game\/|\/node_modules\/|(?:src|href)=["'](?!data:)/i)
assert.doesNotMatch(page,privatePath)
const tags=[...files].map(([name,{bytes}])=>
  '<script type="application/octet-stream" id="azra-'+name+'">'+bytes.toString('base64')+'</script>'
).join('\n')
const offline=page.replace('<!-- AZRA ENTRY -->',()=>tags+'\n<script type="module">'+code(true)+'</script>')
const hosted=page.replace('<!-- AZRA ENTRY -->','<script type="module" src="./story.js"></script>')

// Refuse to include stale files from an older build or unrelated files.
// Ignore macOS filesystem metadata, which isn't part of the release.
async function ensure(path,allowed){
  await mkdir(path,{recursive:true})
  for(const e of await readdir(path,{withFileTypes:true})){
    if(e.name.startsWith('._')||e.name==='.DS_Store')continue
    assert.ok(allowed.includes(e.name)&&!e.isSymbolicLink(),'Unexpected release entry: '+e.name)
  }
}
await ensure(site,['index.html','story.js','assets','LICENSE.txt'])
await writeFile(join(site,'LICENSE.txt'),projectLicense)
await ensure(join(site,'assets'),names)
for(const [name,{bytes}] of files)await writeFile(join(site,'assets',name),bytes)
await writeFile(join(site,'story.js'),code(false))
await writeFile(join(site,'index.html'),hosted)
await writeFile(join(dist,'AZRA.html'),offline)

// Repeatable smoke check on the actual outputs, including Blob URL reads
// and every decoded byte. No browser or server is started by this script.
const saved=await text(join(dist,'AZRA.html'))
assert.ok(saved===offline && saved.includes(license),'Offline HTML write failed')
assert.ok((await text(join(site,'story.js')))===code(false),'Hosted JS write failed')
assert.equal(await text(join(site,'index.html')),hosted)
const payloads=new Map()
for(const line of saved.matchAll(/<script type="application\/octet-stream" id="([^"]+)">([^<]+)<\/script>/g)){
  payloads.set(line[1],{textContent:line[2],remove:()=>payloads.delete(line[1])})
}
assert.equal(payloads.size,names.length)
const resolveFile=assets(types,{getElementById:id=>payloads.get(id)})
const resolveSite=assets(types,null)
for(const [name,{bytes,type}] of files){
  const url=resolveFile(name)
  assert.equal(url,resolveFile(name))
  assert.ok(url.startsWith('blob:'))
  const res=await fetch(url)
  assert.equal(res.headers.get('content-type'),type)
  assert.ok(bytes.equals(Buffer.from(await res.arrayBuffer())),'Offline mismatch: '+name)
  URL.revokeObjectURL(url)
  assert.ok(bytes.equals(await readFile(join(site,resolveSite(name)))),'Site mismatch: '+name)
}
assert.equal(payloads.size,0)

// A ZIP built from explicit entries only. Finder metadata on removable
// drives (._ files) must never become part of the deployable site.
const entries={'LICENSE.txt':Buffer.from(projectLicense),'index.html':Buffer.from(hosted),'story.js':Buffer.from(code(false))}
for(const [name,{bytes}] of files)entries['assets/'+name]=bytes
const archive=zipSync(entries,{level:6,mtime:new Date(2000,0,1)})
const zipFile=join(dist,'AZRA-site.zip')
await writeFile(zipFile,archive)
const extracted=unzipSync(await readFile(zipFile))
assert.deepEqual(Object.keys(extracted).sort(),Object.keys(entries).sort())
for(const [name,bytes] of Object.entries(entries)){
  assert.ok(bytes.equals(extracted[name]),'ZIP mismatch: '+name)
}
console.log('Verified '+names.length+' assets in both releases.\n'+
  'Offline: dist/AZRA.html ('+(Buffer.byteLength(saved)/1048576).toFixed(1)+' MiB)\n'+
  'Hosted: dist/site/ (serve over HTTPS or localhost)\n'+
  'Deployable ZIP: dist/AZRA-site.zip ('+(archive.length/1048576).toFixed(1)+' MiB)')
