import {groups,pick} from './matching'
export type Listing = {
  likeCount?:number; activity?:import('./boardLive').Counts
  writerId?:number; campusVerified?:boolean; id: number; title: string; rent?: number; deposit?: number; houseType?: string
  address?: string; area?: number; rooms?: number; availableFrom?: string; isLiked?: boolean
  hasPhoto?: boolean; description?: string; location?: string; moveInDate?: string
  writerName?: string; content?: string; smokingOk?: boolean|null; lifestyle?: string
}
export const habits = groups.filter(g=>g[0]!=='흡연').flatMap(g=>g.slice(1))
export const types = ['원룸','투룸','오피스텔','빌라','기숙사','아파트']
export const toggle = pick
export function attributes(row: Listing, roommate: boolean) {
  if (roommate) return [
    row.smokingOk == null ? '' : row.smokingOk ? '흡연 가능' : '비흡연',
    ...(row.lifestyle || '').split(',')
  ].filter(Boolean)
  return [row.houseType, row.isLiked ? '관심 매물' : ''].filter(Boolean) as string[]
}
export function discover(rows: Listing[], roommate: boolean, query: string, filters: string[], max: number, sort: string) {
  const terms = query.trim().toLowerCase().split(/\s+/)
  const result = rows.filter(row => {
    const tags = attributes(row, roommate)
    const text = [row.title, row.location, row.address, row.content, row.description, row.houseType,...tags].join(' ').toLowerCase()
    return terms.every(term => text.includes(term)) && (!max || (!!row.rent && row.rent <= max)) &&
      filters.every(tag => tags.includes(tag))
  })
  if (sort === '낮은순' || sort === '높은순') result.sort((a,b) => {
    if (!a.rent || !b.rent) return Number(!!b.rent) - Number(!!a.rent)
    return (a.rent - b.rent) * (sort === '낮은순' ? 1 : -1)
  })
  return result
}
