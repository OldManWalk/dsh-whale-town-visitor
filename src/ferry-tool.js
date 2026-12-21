import {harbour, stops, moods} from './ferry.js'

export function addFerryTool(ctx, config) {
  // Standalone consumers without a DSH profile retain only the four local tools.
  if (!ctx.get?.('profileContext')?.dir) return
  ctx.tools.register({
    name: 'whale_travel_ferry',
    description: '主人问船期先查 status，只有明确想搭船且同意本班公开展示才订。暂停时先看原票。普通散步和自动邀请永不订票。只问时间只答船期。私聊里想一起玩或准备订票时，有 guide 就给一次 guide.markdown，能直接跳过。只问时间、已选独行或在群聊时不索要 UID。要找 UID 也可用 owner_status。主人明确要求记住自己的 B 站数字 UID 才用 owner_set，忘记用 owner_clear。别复述数字、写进气泡、代开个人空间或索要登录信息。主人说自己去或跳过同行用 solo，不改偏好。发「躲猫猫」或点击点赞都能参与，点赞须能认出本人，别保证同框。不能遥控旅人。用原班次取信。只有主人在原私聊已明确说这班上岸后见过旅伴或一起玩过，取信才带 met_in_live。别追问、猜测或据此判奖。没有回执别说已到访。仅在原私聊保留回信 markdown，cabin 是可选小屋邀请，不要求绑定。album 是普通卡册，只有 cards.state 为 ready 才说赠包到账。仅当主人主动要求正式关联才用 pair_start，保留返回的 markdown。只收原私聊的六位旅伴绑定码给 pair_confirm，只有返回 code 才需手填关联码。pair_status 查询，明确要求解除才用 pair_revoke。',
    parameters: {
      type: 'object', additionalProperties: false, required: ['action'],
      properties: {
        action: {type:'string', enum:['owner_set','owner_status','owner_clear','pair_start','pair_status','pair_confirm','pair_revoke','status','book','receipt']},
        answer:{type:'string',pattern:'^[0-9]{6}$',description:'只允许 pair_confirm 使用主人在原私聊主动发回的六位旅伴绑定码，保留前导零。'},
        owner_uid:{type:'string',maxLength:32,description:'仅 owner_set。接受主人明确提供的数字字符串或带 UID 标签的复制文本。六位旅伴绑定码不能当成 UID。'},
        solo:{type:'boolean',description:'仅 book。主人选择这次自己去时设为 true。只跳过这次同行，仍需确认公开内容。'},
        met_in_live:{type:'boolean',description:'仅 receipt。主人已在此私聊亲口提到本班与鱼相遇时设为 true。仅用于私人回信，不上传。'},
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
      render: (_args,result) => [{type:'text', text:result.markdown||(result.guide && result.status!=='schedule' ? result.message+'\n\n'+result.guide.markdown : JSON.stringify(result))}],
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
        ask:async (ticket,together,packs,ordinaryOnly,canGoAlone)=>{
          const questions=ctx.get?.('userQuestions')
          if (!questions?.ask || !exec?.callId || !exec.signal || exec.signal.aborted) return false
          const yes=canGoAlone?'同意公开展示，带上同行设置':'同意这次公开展示并订票'
          const solo='同意公开展示，这次让鱼自己去'
          const response=await questions.ask({
            agent:exec.agent, signal:exec.signal, wait:{callId:exec.callId},
            questions:[{
              id:'whale_board', header:'确认公开出镜',
              question:'北京时间 '+ticket.ferry_id.slice(0,8).replace(/^(....)(..)(..)$/, '$1 年 $2 月 $3 日 ')+ticket.ferry_id.slice(9,11)+':'+ticket.ferry_id.slice(11)+' 计划靠岸，去'+stops[ticket.spot]+'附近逛逛。昵称「'+ticket.name+'」和这句气泡可能出现在直播和明信片里。\n'+ticket.mood+' '+ticket.line+'\n'+(together?'这班带上同行设置，你可以来和我玩躲猫猫。UID 不会显示在画面里。':'只发送本次船期、昵称、这句话、地点与表情。')+(packs?'确认同行后，每人这班可得 1 包卡。还没关联小屋时，先保留已核实的同行记录。':ordinaryOnly?'这张票可以游览和取信。想同行，先选「暂时不订」，在私聊里设置同行。':'')+'要订这班船吗？',
              multiSelect:false,options:[{label:'暂时不订',description:'留在本地一日游，不发出这句话。'},
                {label:yes,description:'只同意上面显示的这一班和这一句话。'},
                ...(canGoAlone?[{label:solo,description:'只订这班普通票。保留同行设置，下次仍可用。'}]:[])],
            }],
          })
          const reply=response?.answers?.[0]
          if (config.ferryEnabled!==true || exec.signal.aborted || reply?.id!=='whale_board' || reply.custom ||
              reply.selected?.length!==1) return false
          if (canGoAlone && reply.selected[0]===solo) return 'solo'
          return reply.selected[0]===yes
        },
      })
      return visit(args,exec?.signal)
    },
  }, {when: () => config.ferryEnabled === true})
}
