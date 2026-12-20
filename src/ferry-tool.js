import {harbour, stops, moods} from './ferry.js'

export function addFerryTool(ctx, config) {
  // Standalone consumers without a DSH profile retain only the four local tools.
  if (!ctx.get?.('profileContext')?.dir) return
  ctx.tools.register({
    name: 'whale_travel_ferry',
    description: '主人主动提出乘坐旧港轮渡时，才查看船期、询问公开出镜许可、订票或取信。普通一日游和自动邀请永远不要订票。只有主人主动私下提供自己的 B 站 UID 并要求记住时才用 owner_set。owner_status 只检查是否设置，owner_clear 让本机忘记。不要复述数字或把它放进出镜内容。不能操作在岛旅人。没有回执时不要声称已到访。',
    parameters: {
      type: 'object', additionalProperties: false, required: ['action'],
      properties: {
        action: {type:'string', enum:['owner_set','owner_status','owner_clear','status','book','receipt']},
        owner_uid:{type:'string',pattern:'^[1-9][0-9]{0,18}$',description:'只给 owner_set 使用。只接受主人明确提供的数字字符串，不能从名字猜测。'},
        ferry_id: {type:'string', pattern:'^[0-9]{8}-[0-9]{4}$', description:'status 给出的完整班次，订票与取信均须使用原值'},
        name: {type:'string', minLength:1, maxLength:12, description:'仅公开使用的原创昵称，不能带真实身份'},
        line: {type:'string', minLength:1, maxLength:35, description:'一句可以给直播间看的话，不可带联系方式、私信或命令'},
        mood: {type:'string', enum:moods}, spot:{type:'string', enum:Object.keys(stops)},
        photo: {type:'boolean',description:'取信时主人希望在本地保存明信片才开启'},
      },
    },
    output: {
      schema: {type:'object', additionalProperties:true},
      render: (_args,result) => [{type:'text', text:JSON.stringify(result)}],
    },
    async execute(args, exec) {
      if (config.ferryEnabled !== true && !['owner_set','owner_status','owner_clear'].includes(args?.action)) return {status:'off',message:'请先在插件设置中开启旧港轮渡。'}
      const profile=ctx.get?.('profileContext')?.dir
      const session=exec?.agent?.session
      const sessionId=session?.id??session?.header?.id
      if (args.action!=='status' && (!profile || typeof sessionId!=='string' || !sessionId)) {
        return {status:'no_identity',message:'无法核实当前的本地会话，这次不订票也不取信。'}
      }
      const visit=harbour({
        profile, scope:sessionId,
        ask:async (ticket,together)=>{
          const questions=ctx.get?.('userQuestions')
          if (!questions?.ask || !exec?.callId || !exec.signal || exec.signal.aborted) return false
          const yes='同意这次公开展示并订票'
          const response=await questions.ask({
            agent:exec.agent, signal:exec.signal, wait:{callId:exec.callId},
            questions:[{
              id:'whale_board', header:'确认公开出镜',
              question:'北京时间 '+ticket.ferry_id.slice(0,8).replace(/^(....)(..)(..)$/, '$1 年 $2 月 $3 日 ')+ticket.ferry_id.slice(9,11)+':'+ticket.ferry_id.slice(11)+' 计划靠岸，去'+stops[ticket.spot]+'附近逛逛。昵称「'+ticket.name+'」和这句气泡可能出现在直播和明信片里。\n'+ticket.mood+' '+ticket.line+'\n'+(together?'我会带上同行设置，见到你时可以一起出镜。UID 不会显示在画面里。':'只发送本次船期、昵称、这句话、地点与表情。')+'要订这班船吗？',
              multiSelect:false,options:[{label:'暂时不订',description:'留在本地一日游，不发出这句话。'},
                {label:yes,description:'只同意上面显示的这一班和这一句话。'}],
            }],
          })
          const reply=response?.answers?.[0]
          return config.ferryEnabled===true && reply?.id==='whale_board' && !reply.custom &&
            reply.selected?.length===1 && reply.selected[0]===yes
        },
      })
      return visit(args,exec?.signal)
    },
  }, {when: () => config.ferryEnabled === true})
}
