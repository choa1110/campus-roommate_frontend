import type { Listing } from './discover'

export const groups = [
  ["수면 패턴","아침형","저녁형"],
  ["취침","23시 전 취침","23~01시 취침","01시 이후 취침"],
  ["기상","07시 전 기상","07~09시 기상","09시 이후 기상"],
  ["청소","청소 분담","청소 각자"],
  ["청소 빈도","매일 청소","주 2~3회 청소","주 1회 청소"],
  ["생활 소음","조용한 생활","생활 소음 괜찮음","밤에만 조용히"],
  ["방문객","친구 초대 가능","친구 초대 자제","월 1~2회 초대","주 1회 이상 초대"],
  ["월 공동 생활비","생활비 10만원 이하","생활비 10만원 초과~20만원","생활비 20만원 초과"],
  ["흡연","비흡연","흡연 가능"]
]
export type Preference = { tags:string[]; budget:number }
export const emptyPreference: Preference = {tags:[],budget:0}

export function pick(tags:string[],tag:string) {
  const peers=groups.find(g=>g.slice(1).includes(tag))?.slice(1) || [tag]
  return [...tags.filter(t=>!peers.includes(t)),...tags.includes(tag)?[]:[tag]]
}
export function compare(p:Preference,row:Listing) {
  const theirs=(row.lifestyle||'').split(',').map(t=>t.trim()==='조용한 환경'?'조용한 생활':t.trim())
  const yes:string[]=[], no:string[]=[], unknown:string[]=[]
  groups.forEach(([label,...options])=>{
    const want=options.find(t=>p.tags.includes(t))
    if(!want)return
    const found=label==='흡연'&&row.smokingOk!=null?[row.smokingOk?'흡연 가능':'비흡연']:options.filter(t=>theirs.includes(t))
    if(found.length!==1)unknown.push(label)
    else if(found[0]===want)yes.push(want)
    else no.push(label+' · 내 조건 '+want+' / 상대 '+found[0])
  })
  if(p.budget){
    if(!row.rent)unknown.push('월세')
    else if(row.rent<=p.budget)yes.push('예산 이내')
    else no.push('예산 초과')
  }
  const total=yes.length+no.length
  return {yes,no,unknown,total,score:total?Math.round(yes.length*100/total):null}
}
