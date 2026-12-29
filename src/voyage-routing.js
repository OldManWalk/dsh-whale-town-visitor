// Tickets are routed by the admitted sailing, never the computer's current clock.
// An isolated transport must never fall back to the real hourly ticket office.
export const officialHarbour='https://toy.oldmanwalk.top'
export const firstVoyage='20270101-0000'
export const isolatedHarbour=()=>process.env.WHALE_FERRY_V2_ORIGIN!==undefined

export function hourlyTicket(action,id){
  return !isolatedHarbour() && ['book','receipt','postcard'].includes(action) &&
    typeof id==='string' && /^\d{8}-\d{4}$/.test(id) && id<firstVoyage
}

export function hourlyCompatible(args){
  return ['identity','clothes','dye','program','kind','replay','illustration','games'].every(
    k=>args?.[k]===undefined)
}

export const wrongOffice=()=>({status:'wrong_ferry',code:'wrong_ferry',
  error:'小时班不带整班游戏或旅行装。',fix:'请查 status 选择元旦起的互动船，原班次不会自动更换。'})
