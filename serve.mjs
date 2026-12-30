import {createServer} from 'node:http'
import {readFile,writeFile} from 'node:fs/promises'
import {extname} from 'node:path'

const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.css':'text/css','.glb':'model/gltf-binary','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg'}
const port=Number(process.env.PORT||4327)
createServer(async(req,res)=>{
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    if(process.env.AZRA_CAPTURE==='yes' && req.method==='POST' && req.headers.origin==='http://127.0.0.1:'+port && req.headers['content-type']==='image/jpeg' && /^\/expose\/\d{1,3}$/.test(path)){
      const i=Number(path.slice(8))
      if(i>191)throw Error()
      const bits=[];let size=0
      for await(const chunk of req){size+=chunk.length;if(size>2500000)throw Error();bits.push(chunk)}
      const data=Buffer.concat(bits)
      if(data[0]!==255||data[1]!==216)throw Error()
      await writeFile(new URL('evidence/listen/'+String(i).padStart(3,'0')+'.jpg',import.meta.url),data,{flag:'wx'})
      res.writeHead(204);res.end();return
    }
    const file=path==='/'?'game/index.html':path.slice(1)
    if(!/^(game|node_modules\/three\/(build|examples\/jsm))\/[\w./-]+$/.test(file)||file.includes('..')||!types[extname(file)])throw Error()
    const data=await readFile(new URL(file,import.meta.url))
    res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-store'})
    res.end(data)
  }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('AZRA · http://127.0.0.1:'+port))
