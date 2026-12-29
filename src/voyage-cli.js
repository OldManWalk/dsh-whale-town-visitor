import os from 'node:os'
import {parseCrossing,mediaWriter} from './ferry-cli.js'
import {receiptText} from './voyage-letter.js'
import {voyageClient,ACTIONS} from './voyage-client.js'

async function body() {
  const chunks=[]
  let total=0
  for await (const part of process.stdin){
    total+=part.length
    if(total>8192) throw new Error('size')
    chunks.push(part)
  }
  const bytes=Buffer.concat(chunks)
  if(bytes.subarray(0,3).toString('hex')==='efbbbf')throw new Error('bad_encoding')
  let text
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
  catch{throw new Error('bad_encoding')}
  return JSON.parse(text)
}

export async function voyageCommand([action,...argv],scope,prefs) {
  let textOnly=false
  const emit=result=>{
    if(result.code && result.status!=='not_accepting') process.exitCode=2
    if(textOnly) return console.log(action==='status'?result.markdown??'暂时无法查票。':receiptText(result))
    if(action!=='submit' || Object.keys(result).length)console.log(JSON.stringify(result,null,2))
  }
  try {
    if (['book','submit'].includes(action) && prefs.ferry==='off') return emit({
      status:'off',code:'off',error:'本机已关闭订票。',fix:'仍可查班次和取信。'})
    let values,approved,out
    if(['book','status','receipt'].includes(action)){
      // Presentation stays local. Preserve the original JSON contract for scripts.
      const format=argv.indexOf('--format')
      let markdown=false
      if (['status','receipt'].includes(action) && format>=0) {
        if (!['markdown','json'].includes(argv[format+1])) throw Error()
        markdown=argv[format+1]==='markdown'
        argv.splice(format,2)
      }
      const row=parseCrossing(['ferry',action,...argv])
      if(!row||action==='book'&&!row.approved)throw Error()
      if (markdown && (row.values.photo || row.values.illustration)) throw Error()
      textOnly=markdown
      ;({values,approved,out}=row)
    } else {
      if(!ACTIONS.includes(action))throw Error()
      const opts={}
      for(let i=0;i<argv.length;i++){
        const flag=argv[i]
        if(Object.hasOwn(opts,flag))throw Error()
        if(flag==='--ferry'||flag==='--request-id'){
          if(!argv[i+1]||argv[i+1].startsWith('--'))throw Error()
          opts[flag]=argv[++i]
        } else if(flag==='--stdin'||flag==='--confirm-materials'||flag==='--confirm-done')opts[flag]=true
        else throw Error()
      }
      if(!opts['--ferry'] || !!opts['--confirm-materials']!==(action==='submit')||!!opts['--confirm-done']!==(action==='promise.done'))throw Error()
      const data=opts['--stdin']?await body():{}
      if(!data||typeof data!=='object'||Array.isArray(data))throw Error()
      values={action,data,ferry_id:opts['--ferry'],requestId:opts['--request-id'],confirmed:opts['--confirm-materials']}
    }
    const visit=voyageClient({entry:'skill',profile:os.homedir(),scope,look:prefs.characterId,ask:()=>approved,
      cardStyle:prefs.cardStyle,includeQRCodes:prefs.includeQRCodes,exportPicture:mediaWriter(out)})
    emit(await visit(values))
  } catch(e) {
    if(e.message==='bad_encoding')return emit({status:'bad_encoding',code:'bad_encoding',
      error:'文字没有完整传到旧港。',fix:'请使用 UTF-8 无 BOM 的 JSON 文件。'})
    const size=e.message==='size'
    emit({status:'declined',code:size?'size':'bad_input',error:size?'输入超过 8192 字节。':'请核对 UTF-8 请求和确认参数。',
      fix:'订票先确认公开。提交需 --stdin 和 --confirm-materials。完成约定另需 --confirm-done。'})
  }
}
