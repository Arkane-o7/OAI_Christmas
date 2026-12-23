export const size=40,capacity=600
export function expand(previous,data){
 if(!data.index)return data.records
 const known=new Map(previous.concat(data.records).map(r=>[r.slot,r]))
 return data.index.map(([slot,rev])=>{
  const row=known.get(slot)
  if(row?.revision!==rev)throw Error('Snapshot refresh needed')
  return row
 })
}
