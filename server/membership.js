export const levels=[
  {name:'Filiz',minimum:0},
  {name:'Çiçek',minimum:5},
  {name:'Petek',minimum:15}
];
export function membership(orders){
  const next=levels.find(level=>orders<level.minimum);
  const current=levels.filter(level=>orders>=level.minimum).at(-1);
  return {name:current.name,orders,next:next?.name??null,remaining:next?next.minimum-orders:0};
}
export function qualifies(minimum,orders){
  return levels.some(level=>level.minimum===minimum && orders>=minimum);
}
