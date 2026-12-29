import {harbour, stops, moods} from './ferry.js'
import {original} from './ferry-art.js'

// DSH's native human question is separate from receipt, scoped to the live
// owner session and tool call. Do not ask from a bridge, group or subagent.
// A visible, prompt-based tool is necessary, never permission to execute it.
function privateArt(ctx,config,exec,sessionId) {
  const agent=exec?.agent
  const session=agent?.session
  const questions=ctx.get?.('userQuestions')
  const callId=exec?.callId
  if (!callId || !exec.signal || !exec.toolSet || !questions?.ask || !session?.header) return
  function privateSession() {
    return config.ferryEnabled===true && !exec.signal.aborted && exec.agent===agent &&
      session===agent.session && session.header.id===sessionId && exec.callId===callId &&
      !session.header.origin && !session.header.delegationDepth && !session.header.parentSession &&
      !session.header.isSeeded && !session.channel && !session.header.channel && !session.isGroup && !exec.channel
  }
  if (!privateSession()) return
  const draw=ctx.tools.definitions?.(agent,exec.toolSet)?.find(t =>
    /^(?:.*__)?(?:image_gen|imagegen|generate_image|image_generate|text_to_image)$/.test(t.name) &&
      t.parameters?.properties?.prompt?.type==='string' &&
      (t.parameters.required??[]).every(key=>key==='prompt'))
  if (!draw) return
  // A resolved step freezes its visible tools. A plugin may have been
  // disabled or replaced while the confirmation card was on screen.
  function available() {
    return privateSession() && ctx.tools.get?.(draw.name,agent)===draw &&
      ctx.tools.definitions(agent,exec.toolSet).includes(draw)
  }
  if (!available()) return
  return {
    session:'dsh:'+sessionId,
    async ask(message){
      if (!available()) return false
      const yes='画一张'
      const signal=AbortSignal.any([exec.signal,AbortSignal.timeout(300000)])
      const response=await questions.ask({agent:exec.agent,signal,wait:{callId:exec.callId},
        questions:[{id:'whale_memory',header:'另存一张创作纪念图',question:message,multiSelect:false,
          options:[{label:'留原版就好',description:'这次不绘图，不用额度。'},
            {label:yes,description:'仅限本人私聊，单独保存，标明为 AI 创作。'}]}]})
      const pick=response?.answers?.[0]
      return !signal.aborted && available() && response?.answers?.length===1 &&
        pick?.id==='whale_memory' && pick.custom===undefined && Array.isArray(pick.selected) &&
        pick.selected.length===1 && pick.selected[0]===yes
    },
  }
}

export function addFerryTool(ctx, config, extend = s => s) {
  // Standalone consumers without a DSH profile retain only the four local tools.
  if (!ctx.get?.('profileContext')?.dir) return
  ctx.tools.register(extend({
    name: 'whale_travel_ferry',
    description: '只问船期就查 status。暂停时先核对原票。普通散步和自动邀请永不订票。主人同意本班公开内容后才订。仅在主人私聊想同行且需要找 UID 时给一次 guide.markdown，明确要求记住自己的 UID 才用 owner_set，忘记用 owner_clear。本次独行用 solo。不复述数字、不代开个人空间、不索要登录信息、不保证同框。UID 只提示认人，不能核实权益。'
      + '在原私聊用原班次取信。本人已说这班见过面才带 met_in_live，不推断、不追问。回执未齐不声称返程。保留回信 markdown，cabin 是可选小屋邀请。album 只打开普通卡册，只有 cards.state 为 ready 才说赠包到账。本人要求关联小屋才用 pair_start，保留返回的入口。只收原私聊的六位旅伴绑定码给 pair_confirm，只有返回 code 才需手填关联码。pair_status 查询，明确要求解除才用 pair_revoke。'
      + '如需另画，先用 photo 和 original 取信，交付实拍原片与回信。只在本人原私聊、有独立文生图且费用明确时才用 memory 另问一次。只有 art_prompt 允许把 prompt 单独交给该工具一次，不附聊天、链接、原图或票据。另存并附 label，不冒充实拍。未同意、失败或超时就停，不追问、不重试。',
    parameters: {
      type: 'object', additionalProperties: false, required: ['action'],
      properties: {
        action: {type:'string', enum:['owner_set','owner_status','owner_clear','pair_start','pair_status','pair_confirm','pair_revoke','status','book','receipt','memory']},
        answer:{type:'string',pattern:'^[0-9]{6}$',description:'只允许 pair_confirm 使用主人在原私聊主动发回的六位旅伴绑定码，保留前导零。'},
        owner_uid:{type:'string',maxLength:32,description:'仅 owner_set。接受主人明确提供的数字字符串或带 UID 标签的复制文本。六位旅伴绑定码不能当成 UID。'},
        solo:{type:'boolean',description:'仅 book。主人选择这次自己去时设为 true。只跳过这次同行，仍需确认公开内容。'},
        met_in_live:{type:'boolean',description:'仅 receipt。主人已在此私聊亲口提到本班与鱼相遇时设为 true。仅用于私人回信，不上传。'},
        ferry_id: {type:'string', pattern:'^[0-9]{8}-[0-9]{4}$', description:'status 给出的完整班次，订票与取信均须使用原值'},
        name: {type:'string', minLength:1, maxLength:12, description:'仅公开使用的原创昵称，不能带真实身份'},
        line: {type:'string', minLength:1, maxLength:35, description:'一句可以给直播间看的话，不可带联系方式、私信或命令'},
        mood: {type:'string', enum:moods}, spot:{type:'string', enum:Object.keys(stops)},
        caption:{type:'string',minLength:1,maxLength:24,description:'只在保存返程实拍时选填。给这趟风景写一句手写短笺，留在本机，不写身份、回码和领取信息。'},
        photo: {type:'boolean',description:'仅 receipt。主人希望在本地保存旅途照片才开启。'},
        original: {type:'boolean',description:'仅 receipt，与 photo 同用。先交付实拍原片，加印版另外保留。不会自动发起绘图。'},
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
      // An explicit group context must never receive a private setup hint,
      // identify an owner, or turn a shared remark into a cabin invitation.
      const group=!!(session?.isGroup || session?.channel?.isGroup || exec?.channel?.isGroup)
      if (group && /^(owner|pair)_/.test(args?.action))
        return {status:'no_identity',message:'请在本人私聊里管理同行设置和小屋关联。'}
      if (group && args?.action==='receipt' && args.met_in_live===true) args={...args,met_in_live:false}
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
      if (['memory_confirm','memory_skip'].includes(args.action)) return original()
      let artHost
      if (['memory','receipt'].includes(args.action)) {
        try { artHost=privateArt(ctx,config,exec,sessionId) } catch {}
      }
      const visit=harbour({
        profile, scope:group && args.action==='status' ? undefined : sessionId, artHost, cardStyle:config.cardStyle, includeQRCodes:config.includeQRCodes===true,
        ask:async (ticket,together,packs,ordinaryOnly,canGoAlone)=>{
          const questions=ctx.get?.('userQuestions')
          if (!questions?.ask || !exec?.callId || !exec.signal || exec.signal.aborted) return false
          const yes=canGoAlone?'同意公开展示，带上同行设置':'同意这次公开展示并订票'
          const solo='同意公开展示，这次不附同行提示'
          const response=await questions.ask({
            agent:exec.agent, signal:exec.signal, wait:{callId:exec.callId},
            questions:[{
              id:'whale_board', header:'确认公开出镜',
              question:'北京时间 '+ticket.ferry_id.slice(0,8).replace(/^(....)(..)(..)$/, '$1 年 $2 月 $3 日 ')+ticket.ferry_id.slice(9,11)+':'+ticket.ferry_id.slice(11)+' 计划靠岸，去'+stops[ticket.spot]+'附近逛逛。昵称「'+ticket.name+'」和这句气泡可能出现在直播和明信片里。\n'+ticket.mood+' '+ticket.line+'\n'+(together?'这班可带上同行设置。上岸后欢迎来直播间找我，UID 不会显示在画面里。':'只发送本次船期、昵称、这句话、地点与表情。')+(packs?'同行礼需核实本人归属，以回信为准。':ordinaryOnly?'这张票可以游览和取信。想同行，先选「暂时不订」，在私聊里设置同行。':'')+'要订这班船吗？',
              multiSelect:false,options:[{label:'暂时不订',description:'留在本地一日游，不发出这句话。'},
                {label:yes,description:'只同意上面显示的这一班和这一句话。'},
                ...(canGoAlone?[{label:solo,description:'只订这班普通票。保留同行设置，下次仍可用。'}]:[])],
            }],
          })
          const reply=response?.answers?.[0]
          if (config.ferryEnabled!==true || exec.signal.aborted || response?.answers?.length!==1 ||
              reply?.id!=='whale_board' || reply.custom || !Array.isArray(reply.selected) || reply.selected.length!==1) return false
          if (canGoAlone && reply.selected[0]===solo) return 'solo'
          return reply.selected[0]===yes
        },
      })
      return visit(args,exec?.signal)
    },
  },ctx,config), {when: () => config.ferryEnabled === true})
}
