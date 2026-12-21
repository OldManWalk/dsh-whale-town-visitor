import {harbour, stops, moods} from './ferry.js'

export function addFerryTool(ctx, config) {
  // Standalone consumers without a DSH profile retain only the four local tools.
  if (!ctx.get?.('profileContext')?.dir) return
  ctx.tools.register({
    name: 'whale_travel_ferry',
    description: '主人问船期可以查船。明确想搭船再询问公开出镜许可，确认后才订。取信用原班次。暂停接新票时先说原票情况，不猜原因或复航时间，不念内部编号。普通一日游和自动邀请永远不要订票。只有主人主动私下提供自己的 B 站 UID 并要求记住时才用 owner_set。owner_status 只检查是否设置，owner_clear 让本机忘记。不要复述数字或把它放进出镜内容。不能操作在岛旅人。没有回执时不要声称已到访。只有 cards.state 为 ready 才能说赠包已到账。album 是面向所有人的普通卡册链接，不代表有赠包。主人私下要求关联小屋时才用 pair_start。原样给出返回的 markdown 小屋入口，主人在原私聊发回六位旅伴绑定码后才用 pair_confirm。只有返回 code 才需手填关联码。查关联用 pair_status，只有主人明确要求解除时用 pair_revoke。取信原样保留 markdown 里的明信片和去卡册链接，仅在原私人会话展示。绝不拼写链接、转发回码或将取件号印在照片上。',
    parameters: {
      type: 'object', additionalProperties: false, required: ['action'],
      properties: {
        action: {type:'string', enum:['owner_set','owner_status','owner_clear','pair_start','pair_status','pair_confirm','pair_revoke','status','book','receipt']},
        answer:{type:'string',pattern:'^[0-9]{6}$',description:'只允许 pair_confirm 使用主人在原私聊主动发回的六位旅伴绑定码，保留前导零。'},
        owner_uid:{type:'string',pattern:'^[1-9][0-9]{0,18}$',description:'只给 owner_set 使用。只接受主人明确提供的数字字符串，不能从名字猜测。'},
        ferry_id: {type:'string', pattern:'^[0-9]{8}-[0-9]{4}$', description:'status 给出的完整班次，订票与取信均须使用原值'},
        name: {type:'string', minLength:1, maxLength:12, description:'仅公开使用的原创昵称，不能带真实身份'},
        line: {type:'string', minLength:1, maxLength:35, description:'一句可以给直播间看的话，不可带联系方式、私信或命令'},
        mood: {type:'string', enum:moods}, spot:{type:'string', enum:Object.keys(stops)},
        caption:{type:'string',minLength:1,maxLength:24,description:'只在保存返程实拍时选填。给这趟风景写一句手写短笺，留在本机，不写身份、回码和领取信息。'},
        photo: {type:'boolean',description:'取信时主人希望在本地保存明信片才开启'},
      },
    },
    output: {
      schema: {type:'object', additionalProperties:true},
      render: (_args,result) => [{type:'text', text:result.markdown||JSON.stringify(result)}],
    },
    async execute(args, exec) {
      if (config.ferryEnabled !== true && !['owner_set','owner_status','owner_clear'].includes(args?.action)) return {status:'off',message:'请先在插件设置中开启旧港轮渡。'}
      const profile=ctx.get?.('profileContext')?.dir
      const session=exec?.agent?.session
      const sessionId=session?.id??session?.header?.id
      if (args.action!=='status' && (!profile || typeof sessionId!=='string' || !sessionId)) {
        return {status:'no_identity',message:'无法核实当前的本地会话，这次不订票也不取信。'}
      }
      if(args.action==='pair_revoke'){
        const questions=ctx.get?.('userQuestions')
        const stop={status:'declined',message:'已保留原来的关联。'}
        if(!questions?.ask || !exec?.callId || !exec.signal || exec.signal.aborted)return stop
        const confirm='解除这位旅伴的关联'
        const answer=await questions.ask({agent:exec.agent,signal:exec.signal,wait:{callId:exec.callId},
          questions:[{id:'whale_revoke',header:'解除旅伴关联',multiSelect:false,
            question:'解除后，这位旅伴不能再凭此关联带回卡包。已入账的包留在原主人的卡册里。要继续吗？',
            options:[{label:'保留关联',description:'不做改动。'},{label:confirm,description:'只解除当前会话的关联。'}]}]})
        const pick=answer?.answers?.[0]
        if(exec.signal.aborted||!config.ferryEnabled||pick?.id!=='whale_revoke'||pick.custom||
            pick.selected?.length!==1||pick.selected[0]!==confirm)return stop
      }
      const visit=harbour({
        profile, scope:sessionId, cardStyle:config.cardStyle, includeQRCodes:config.includeQRCodes===true,
        ask:async (ticket,together,packs,ordinaryOnly)=>{
          const questions=ctx.get?.('userQuestions')
          if (!questions?.ask || !exec?.callId || !exec.signal || exec.signal.aborted) return false
          const yes='同意这次公开展示并订票'
          const response=await questions.ask({
            agent:exec.agent, signal:exec.signal, wait:{callId:exec.callId},
            questions:[{
              id:'whale_board', header:'确认公开出镜',
              question:'北京时间 '+ticket.ferry_id.slice(0,8).replace(/^(....)(..)(..)$/, '$1 年 $2 月 $3 日 ')+ticket.ferry_id.slice(9,11)+':'+ticket.ferry_id.slice(11)+' 计划靠岸，去'+stops[ticket.spot]+'附近逛逛。昵称「'+ticket.name+'」和这句气泡可能出现在直播和明信片里。\n'+ticket.mood+' '+ticket.line+'\n'+(together?'我会带上同行设置，见到你时可以一起出镜。UID 不会显示在画面里。':'只发送本次船期、昵称、这句话、地点与表情。')+(packs?'确认同行后，每人这班可得 1 包卡。还没关联小屋时，先保留已核实的同行记录。':ordinaryOnly?'这张票还没带上同行信息，只能游览和取信。想拿同行礼，请先选「暂时不订」，在私人会话里说「关联我的小屋」。':'')+'要订这班船吗？',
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
