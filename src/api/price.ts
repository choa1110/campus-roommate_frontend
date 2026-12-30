// All forms and API amounts use won.
export function formatPrice(won?: number | null) {
  if (!won || won < 0) return '미입력'
  return won % 10000 === 0 ? (won / 10000).toLocaleString('ko-KR') + '만원' : won.toLocaleString('ko-KR') + '원'
}

export function validAmount(text: string) {
  return text === '' || (/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text) && parseAmount(text) <= 2147483647)
}

export function parseAmount(text: string) {
  return Number(text.replace(/,/g, ''))
}
