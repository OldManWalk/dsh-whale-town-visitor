// Use the DSH web profile's existing store generation. Never rebuild or erase
// another plugin's node_modules to get through an incompatible add operation.
import {readFileSync, statSync, existsSync, realpathSync} from 'node:fs'
import {homedir} from 'node:os'
import {spawnSync} from 'node:child_process'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

const dsh='0.2.2-rc.5'
const oldTool={version:'10.28.2',bin:'pnpm.cjs'}
const newTool={version:'12.26.0',bin:'pnpm.mjs'}

export function storeTool(text) {
  if(text===null) return newTool
  if(typeof text!=='string'||!text.trim())return null
  let packageManager,storeDir
  if(text.trimStart().startsWith('{')){
    try{({packageManager,storeDir}=JSON.parse(text))}catch{return null}
  }else{
    const field=name=>text.match(new RegExp('^'+name+String.raw`:[ \t]*([^\r\n]+)`,'m'))?.[1]?.trim().replace(/^['"]|['"]$/g,'')
    packageManager=field('packageManager')
    storeDir=field('storeDir')
  }
  const version=typeof packageManager==='string'&&packageManager.match(/^pnpm@(10|11|12)\.\d+\.\d+$/)?.[1]
  const generation=typeof storeDir==='string'&&storeDir.match(/[/\\]v(10|11)[/\\]?$/)?.[1]
  if(!version||!generation)return null
  if(version==='10'&&generation==='10')return oldTool
  if((version==='11'||version==='12')&&generation==='11')return newTool
  return null
}

function choose(){
  const setting=process.env.DSH_HOME
  const home=setting?.trim()?setting.replace(/^~(?=[/\\]|$)/,()=>homedir()):path.join(homedir(),'.dsh')
  const manifest=path.resolve(home,'profiles','web','node_modules','.modules.yaml')
  const info=statSync(manifest,{throwIfNoEntry:false})
  if(!info)return storeTool(null)
  if(!info.isFile()||info.size>16*1024*1024)return null
  return storeTool(readFileSync(manifest,'utf8').replace(/^\uFEFF/,''))
}

// npm exec places its resolved runtime on PATH. Use only a matching pair in
// one node_modules. The CLI can supply a command and fixed arguments to pnpm,
// so a Windows .exe shim or dependency postinstall is unnecessary.
function tools(tool) {
  for(const item of (process.env.PATH||'').split(path.delimiter)){
    const bin=path.resolve(item)
    if(path.basename(bin)!=='.bin'||path.basename(path.dirname(bin))!=='node_modules')continue
    const modules=path.dirname(bin)
    const match=(name,version)=>{
      const file=path.join(modules,name,'package.json')
      if(!existsSync(file))return false
      const meta=JSON.parse(readFileSync(file,'utf8'))
      return meta.name===name && meta.version===version
    }
    if(!match('pnpm',tool.version)||!match('@deepseek-ai/dsh',dsh))continue
    return {pnpm:path.join(modules,'pnpm','bin',tool.bin),cli:path.join(modules,'@deepseek-ai','dsh','lib','bin.js')}
  }
  throw Error('Required DSH and pnpm versions could not be loaded together.')
}

async function run(){
  const tool=choose()
  if(!tool)throw Error('Unknown web profile store. Use your original DSH package manager. No files were removed.')
  if(process.argv[2]!=='--install'){
    console.log('[Whale Travel] DSH Web / pnpm '+tool.version)
    console.log('[Whale Travel] Preparing DSH and dependencies. A first install may take several minutes. Please keep this window open.')
    // All shell arguments are constants. Local archive paths stay out of the shell.
    const args=['exec','--yes','--ignore-scripts','--package=pnpm@'+tool.version,'--package=@deepseek-ai/dsh@'+dsh,'--','node','install-web.mjs','--install']
    const win=process.platform==='win32'
    const child=spawnSync(win?process.env.ComSpec:'npm',win?['/D','/C','npm',...args]:args,
      {stdio:'inherit',cwd:import.meta.dirname})
    process.exitCode=child.status??1
    return
  }
  const {pnpm,cli}=tools(tool)
  const archive=path.join(import.meta.dirname,'dsh-whale-travel-1.1.1.tgz')
  if(!existsSync(archive)||!statSync(archive).isFile())throw Error('Local release archive missing. Extract the complete WhaleTravel package first.')
  if(process.env.WHALE_TRAVEL_SOURCE&&path.resolve(process.env.WHALE_TRAVEL_SOURCE)!==archive)
    throw Error('This installer only accepts its matching release archive.')
  const source=archive
  const {runCli}=await import(pathToFileURL(realpathSync.native(cli)))
  process.argv=[process.execPath,cli,'plugin','--profile','web','add',source,'--ignore-scripts','--reporter=append-only']
  await runCli({packageManager:{command:process.execPath,args:[pnpm],env:{}}})
}

if(import.meta.main)run().catch(error=>{
  console.error('[Whale Travel] '+error.message)
  process.exitCode=1
})
