"""Read-only DSH capability adapter. Opt-in experiments; never a game writer.

The host binds the turn and identity before invoking a model. Tool arguments
cannot select another actor, access files/network, or commit a speech/action.
Returned proposals still require the existing director's freshness/queue gate.
"""
from copy import deepcopy
import hashlib,json,re,time
from .town_speech_policy import public_query, output_allowed
from .agent_safety import public_unsafe
from .agent_audio import narration_text
from . import public_sky

TOOLS=('town.now','town.me','town.rules','town.recent','town.travel')
PRIVATE=re.compile(r'(?:^_|location|latitude|longitude|coordinate|source_url|endpoint|secret|credential|api_key|raw_|_anchor|_reply_names)',re.I)

_WEATHER_LINE = re.compile(
    r'天气|天色|阴天|多云|少云|晴天|放晴|乌云|云还没散|下雨|雨点|雨声|雨后|小雨|大雨|'
    r'下雪|飘雪|刮风|海风|风大|风凉|有点(?:凉|冷|热)|偏(?:凉|冷|热)|气温'
)


def _project(value,depth=0):
    if depth>10:return None
    if value is None or type(value) in (bool,int,float):return value
    if isinstance(value,str):
        if len(value)>320 or not output_allowed(value) or public_unsafe(value):return None
        return value
    if isinstance(value,list):return [_project(v,depth+1) for v in value[:12]]
    if isinstance(value,dict):
        return {k:_project(v,depth+1) for k,v in value.items() if isinstance(k,str) and not PRIVATE.search(k)}
    return None

def _signature(context):
    from .solar_context import align_context
    context=align_context(context)
    # These are authoritative facts. Generated prose/old quotes never establish
    # current participation or project completion.
    focus=context.get('dialogue',{}).get('focus',{})
    data={'session_id': context.get('session_id'), 'viewer_state': context.get('viewer_state'),
          'resources': context.get('resources')}
    jp = context.get('joint_project')
    if isinstance(jp, dict):
        data['joint_project'] = {k: jp[k] for k in (
            'id','name','stage','status','stageIndex','complete','waiting','siteState','siteWorkOpen','phase',
        ) if k in jp}
    else:
        con = context.get('construction')
        data['construction'] = ({k: con.get(k) for k in ('id','kind','stage','complete','status')} if isinstance(con, dict) else con)
    from .solar_context import project as solar_project
    environment=solar_project(context.get('environment'))
    if environment is not None:
        data['environment']={k: environment.get(k) for k in ('phase','season','day_phase') if k in environment}
    sky=public_sky.project(context.get('town_sky'))
    if sky is not None:data['town_sky']=sky
    if type(context.get('story_paused')) is bool:data['story_paused']=context['story_paused']
    data['focus']={k:focus.get(k) for k in ('id','kind','facts')}
    data['meal']=context.get('meal')
    window=context.get('live_window') or {}
    # Canonical AgentDirector context stores the receipt at the top level.
    # Older replay/shadow packets may only carry live_window.current_event;
    # cover both without allowing one copy to bypass freshness validation.
    data['current_event']=deepcopy(context.get('current_event',window.get('current_event')))
    data['legacy_current_event']=deepcopy(window.get('current_event'))
    data['recent_town']=window.get('recent_town')
    data['participated']=window.get('participated')
    data['host_guidance']=deepcopy(context.get('host_guidance'))
    scene=context.get('map_scene') or {}
    data['scenery']={k:scene.get(k) for k in ('farm_supply','garden_display')}
    if context.get('_npc_profiles'):
        data['npc_profiles'] = context['_npc_profiles']
    from .memory_context import fingerprint
    data['memory_revision']=fingerprint(context.get('memory_packet'))
    from .mayor_life import observation
    life = observation(context)
    if life:
        data['mayor_life'] = life
    from .life_plugin import tour
    life_tour=tour(context)
    if life_tour:
        data['life_tour']=life_tour
    from .dsh_life_story import for_turn
    data['slow_life_story'] = for_turn(context)
    data['free_life'] = context.get('free_life')
    if context.get('mayor_growth') is not None:
        data['mayor_growth']=deepcopy(context.get('mayor_growth'))
    return hashlib.sha256(json.dumps(data,sort_keys=True,ensure_ascii=False,allow_nan=False).encode()).hexdigest()

class TownReadPlugin:
    def __init__(self,context,query,*,previous=(),signed=False,now=time.monotonic,ttl=8):
        focus = context.get('dialogue', {}).get('focus', {})
        limit = 15 if focus.get('kind') == 'ambient_host' and context.get('free_life') else 12
        if not 0<ttl<=limit:raise ValueError('turn_ttl')
        self.now=now;self.expires=now()+ttl
        focus = context.get('dialogue',{}).get('focus',{})
        semantic = focus.get('kind')=='audience_observation' and focus.get('facts',{}).get('semantic_question') is True
        semantic = semantic or bool(focus.get('facts', {}).get('neighbor_detail'))
        self.query = public_query(query, previous=previous, signed=signed, semantic_questions=semantic)
        self.allowed=self.query is not None
        from .solar_context import align_context
        self.context=deepcopy(align_context(context));self.signature=_signature(context)
        self.received=False

    @staticmethod
    def definitions():
        tools = [dict(name=name,description={
            'town.now':'读取当前工程、资源、活动和相关角色档案；清理完成不等于建筑完工，角色档案不代表现场。',
            'town.me':'读取本次提问者本人已提交的安排、当前状态和回执。',
            'town.rules':'读取当前可用弹幕玩法。',
            'town.recent':'读取本次问题相关的近期游戏窗口；旧记录不代表当前状态。'}[name],
            inputSchema=dict(type='object',properties={},additionalProperties=False)) for name in TOOLS if name != 'town.travel']
        tools.append(dict(name='town.travel',description='读取鲸鲸来访的今日公开内容、路线与旅行素材，不代表实机到场。',
                          inputSchema=dict(type='object',properties={},additionalProperties=False)))
        return tools

    def _check(self):
        if not self.allowed:raise ValueError('out_of_scope')
        if self.now()>=self.expires:raise ValueError('turn_expired')

    def call(self,name,arguments=None):
        self._check()
        if name not in TOOLS or arguments not in (None,{}):raise ValueError('capability_denied')
        c=self.context;focus=c.get('dialogue',{}).get('focus',{})
        if name=='town.now' and c.get('free_life'):
            topic = (focus.get('facts') or {}).get('topic')
            life = deepcopy(c['free_life'])
            life.pop('observed_weather', None)
            if material := life.get('book_material'):
                life['book_material'] = {key: material[key] for key in ('passage', 'anchors')}
            viewpoint = life.get('whale_viewpoint')
            if viewpoint is not None:
                life['whale_viewpoint'] = True
                life.pop('memories', None)
                life.pop('companion_memories', None)
                life.pop('observations', None)
                life.pop('experience', None)
                life.pop('hourly_memory', None)
                life.pop('hourly_hint', None)
                if intention := life.get('kev_intention'):
                    companion = intention.get('companion')
                    if companion:
                        companion.pop('id', None)
                    if memory := intention.get('memory'):
                        memory.pop('id', None)
                    if observation := intention.get('observation'):
                        intention['observation'] = {field: observation[field] for field in ('subject', 'stage')}
                        if observation.get('cg'):
                            intention['observation']['cg'] = True
                    life['characters'] = [companion] if companion else []
                else:
                    life['characters'] = life['characters'][:3]
            elif focus['kind'] in ('ambient_host', 'resident_moment'):
                recent = life.get('recent_lines', ())
                life['recent_lines'] = [line for line in recent if not _WEATHER_LINE.search(line)]
                thread = life.get('thread') or {}
                trend = thread.get('weather_trend') or {}
                changed = trend.get('yesterday') and trend.get('today') and trend['yesterday'] != trend['today']
                if not changed:
                    thread.pop('weather_trend', None)
                    scene = life.get('scene') or {}
                    for key in ('weather', 'temperature_feel', 'wet'):
                        scene.pop(key, None)
            data = dict(focus=dict(kind=focus['kind'], facts=dict(topic=topic)),
                        free_life=life)
        elif name=='town.now':
            data=dict(construction=c.get('construction'),resources=c.get('resources'),current_event=deepcopy(c.get('current_event')),event=focus.get('facts',{}).get('event'),focus=focus,
                      scenery={k:(c.get('map_scene') or {}).get(k) for k in ('farm_supply','garden_display')},
                      social_linkage=deepcopy(c.get('social_linkage',{})),
                      host_guidance=deepcopy(c.get('host_guidance')))
            if c.get('joint_project') is not None:
                data['construction'] = deepcopy(c['joint_project'])
                data['construction_policy'] = '播报工程名称和阶段状态。已备齐表示仍等开工。只说看到的施工或已完成的节点。'
                if focus.get('kind') == 'ambient_host' and (focus.get('facts') or {}).get('topic') == 'construction':
                    from .presenter_facts import broadcast_worksite
                    worksite = broadcast_worksite(c['joint_project'])
                    if worksite:
                        data['broadcast_focus'] = worksite
            if c.get('meal') is not None:data['meal']=deepcopy(c.get('meal'))
            from .solar_context import project as solar_project
            environment=solar_project(c.get('environment'))
            if environment is not None:data['environment']=environment
            sky=public_sky.project(c.get('town_sky'))
            if sky is not None and focus.get('kind') != 'ambient_host':
                if focus.get('kind') != 'audience_observation' or not public_sky.temperature_query(self.query):
                    sky.pop('temperature_c', None)
                data['town_sky'] = sky
            if type(c.get('story_paused')) is bool:
                data['story_paused'] = c['story_paused']
            if isinstance(c.get('town_almanac'),dict):
                data['town_almanac']=deepcopy(c['town_almanac'])
                if focus.get('kind') == 'ambient_host':
                    data['town_almanac'].pop('weather_story', None)
            # A planned template/old scene line is not settlement evidence.
            # Derive the public result from kind/state/loss before either copy
            # enters a model receipt; leave the authoritative source unchanged.
            event=deepcopy(data['event'])
            if isinstance(event,dict):
                from .event_outcome import outcome,result_text
                event['result_outcome']=outcome(event)
                if event['result_outcome']!='pending':event['result_text']=result_text(event)
                data['event']=event
            # Never copy whole raw dialogue, model configuration or internal map.
            data['focus']={k:focus.get(k) for k in ('kind','facts')}
            data['current_event']=deepcopy(c.get('current_event'))
            data['focus']['facts']=dict(data['focus'].get('facts') or {})
            if c.get('joint_project') and focus.get('kind') == 'construction_progress':
                data['focus']['facts'] = deepcopy(c['joint_project'])
            for key in ('quote','conversation'):data['focus']['facts'].pop(key,None)
            if isinstance(event,dict):data['focus']['facts']['event']=deepcopy(event)
            from .dsh_character_voice import context_for
            character = context_for(focus, self.query, c.get('_npc_profiles'),
                                    story_paused=c.get('story_paused') is True)
            if character:
                data['character_voice'] = character
            from .mayor_life import observation
            life = observation(c)
            from .life_plugin import tour
            from .dsh_life_story import for_turn
            slow_story = for_turn(c)
            life_context = c
            if focus.get('kind') == 'ambient_host':
                life_context = dict(c, town_sky=None, town_almanac=data.get('town_almanac'))
            life_tour=tour(life_context)
            if slow_story:
                data['slow_life_story'] = slow_story
            elif life_tour:
                data['life_tour']=life_tour
            elif life:
                data['mayor_life'] = life
        elif name=='town.travel':
            from .whale_travel import load_travel
            data=load_travel()
        elif name=='town.me':
            from .dsh_status import receipt
            data=dict(viewer_state=c.get('viewer_state'),current_status=receipt(c))
            memory=c.get('memory_packet')
            if isinstance(memory,dict):
                data['historical_profile']=dict(
                    scope='own_history_not_current_status',
                    facts=memory.get('profile',{}),
                    warm_memories=deepcopy(memory.get('warm_memories',[])[:2]))
            if isinstance(c.get('mayor_growth'),dict):
                data['mayor_growth']=deepcopy(c['mayor_growth'])
        elif name=='town.rules':
            from .gameplay_help import MINIGAME_TIMING
            data=dict(commands=['开工','伐木','运粮','施工','休息','钓鱼','赏花','报名','叠猫猫','快跑','跳舞'],
                      minigames={
                          '应援': '点直播间的赞，小人就会拿双荧光棒转圈',
                          '叠猫猫': '大家叠成猫塔，倒计时越少晃得越快，归零会倒下',
                          '快跑': '奶豆在屏幕上左右来回追大家，倒计时结束会追上',
                          '跳舞': '发跳舞加入正在进行的群舞',
                      },
                      minigame_timing=MINIGAME_TIMING + '一次只开一局，同一人只显示一个角色，小游戏不计积分。',
                      event_instruction=focus.get('facts',{}).get('available_actions'),
                      construction_stages=['清理废墟','修筑建造','装修收尾'],
                      supply=(c.get('map_scene') or {}).get('farm_supply'))
        else:
            data=dict(live_window=deepcopy(c.get('live_window')),character_history=deepcopy(c.get('character_history')))
            facts = focus.get('facts', {})
            domain = facts.get('conversation_domain')
            if domain in ('town', 'everyday') and re.search(r'昨天|前天|上次|刚才|后来|还记得', self.query):
                for row in facts.get('conversation', ()):
                    if isinstance(row, dict) and row.get('_compressed'):
                        summary = row.get('summary')
                        if isinstance(summary, dict) and domain in (summary.get('topics') or []):
                            data['own_prior_conversation'] = {
                                'scope': 'speaker_history_not_current_facts',
                                **{key: summary[key] for key in ('day', 'recent_question', 'recent_reply') if key in summary},
                            }
                            break
            # Free audience utterances do not become durable DSH tool facts.
            if isinstance(data['live_window'],dict):data['live_window'].pop('messages',None)
            memory=c.get('memory_packet')
            if isinstance(memory,dict):
                data['personal_memory']={k:deepcopy(memory.get(k)) for k in (
                    'scope','based_on_seq','episodes','warm_memories',
                    'retrieval','calendar_dates_verified')}
                # These are the same personal collaborations without provenance.
                # Keep shared/current event evidence; send personal episodes once.
                if memory.get('episodes'):data.pop('character_history',None)
        result=dict(schema_version=1,trust='authority_projection',query=self.query,facts=_project(data))
        if len(json.dumps(result,ensure_ascii=False))>16000:raise ValueError('tool_result_bound')
        return result

    def accept_candidate(self,proposal,current_context,*,consume=True):
        self._check()
        if self.received:raise ValueError('duplicate_turn')
        if _signature(current_context)!=self.signature:raise ValueError('facts_changed')
        # No caller can use this adapter to request construction, camera or writes.
        if not isinstance(proposal,dict) or proposal.get('construction_intent') is not None or proposal.get('camera_intent') is not None:
            raise ValueError('capability_denied')
        if narration_text(proposal.get('text'))!=proposal.get('text'):raise ValueError('stage_direction')
        # Event facts are authoritative. Check a bound event claim before the
        # generic public-safety gate so a stale success is diagnosed as a fact
        # mismatch instead of being silently classified as a generic output
        # block. The safety gate still runs immediately afterward.
        from .dsh_event_grounding import validate as validate_event
        event_focus=self.context.get('dialogue',{}).get('focus',{})
        if event_focus.get('category')=='event' and isinstance(proposal.get('text'),str):
            validate_event(proposal['text'],self.context)
        from .presenter_proposals import checked_proposal
        from .speech_quality import validate_grounding
        checked=checked_proposal(proposal,self.context)
        from .dsh_status import validate as validate_status
        validate_status(checked['text'],self.context)
        validate_event(checked['text'],self.context)
        from .memory_context import validate_dates, validate_display_claims
        validate_dates(checked['text'],self.context)
        validate_display_claims(checked['text'],self.context)
        validate_grounding(checked['text'],self.context)
        self.received=consume
        return checked
