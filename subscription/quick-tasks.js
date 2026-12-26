// The seed chooses the parameters only. Keep the rules and the amount of work fixed.
function variants(seed){
  let state=Math.imul(seed,0x9e3779b1)>>>0
  const pick=(lo,hi)=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return lo+Math.floor((state/4294967296)*(hi-lo+1))
  }
  const shuffle=values=>{
    const out=[...values]
    for(let i=out.length-1;i>0;i--){
      const j=pick(0,i)
      ;[out[i],out[j]]=[out[j],out[i]]
    }
    return out
  }
  return {pick,shuffle}
}

function cards({pick,shuffle}){
  const start=shuffle('123456789').slice(0,6)
  const shift=pick(2,3),swap=pick(3,5)
  const row=start.slice(-shift).concat(start.slice(0,-shift))
  row.splice(1,4,...row.slice(1,5).reverse())
  ;[row[0],row[swap-1]]=[row[swap-1],row[0]]
  return {
    label:'规则执行',
    prompt:`六张牌从左到右为 ${start.join(' ')}。每步均从左起重新编号，首位为第 1 位。将最右边 ${shift} 张按原顺序移到最左边，再倒排第 2 到第 5 位的牌（含两端），最后交换第 1 位和第 ${swap} 位。按最终顺序从左到右拼成的六位数是多少？`,
    answer:row.join('')
  }
}

function points({pick}){
  const a=pick(231,486),b=pick(531,896),m=pick(13,29),n=pick(12,24)
  const rate=pick(81,94),extra=pick(106,298)
  return {
    label:'精确计算',
    prompt:`用积分兑换两类物品。甲每件 ${a} 分，兑换 ${m} 件。乙每件 ${b} 分，兑换 ${n} 件。两类物品的原价合计只收 ${rate}%，再加 ${extra} 分配送费。仅在最后一步四舍五入到整数，总共扣多少积分？`,
    answer:String(Math.floor(((a*m+b*n)*rate+50)/100)+extra)
  }
}

function trace({pick,shuffle}){
  const x0=pick(2,9),y0=pick(10,16)
  const values=shuffle([1,3,5,7,9]).slice(0,3).concat(shuffle([2,4,6,8]).slice(0,3))
  const seq=shuffle(values)
  let x=x0,y=y0
  for(const n of seq){
    if(n%2===1)x=(x+y+n)%17
    else y=(x*y+n)%19
    ;[x,y]=[y,x]
  }
  return {
    label:'程序跟踪',
    prompt:`初始 x=${x0}，y=${y0}。按顺序从 [${seq.join(',')}] 逐个取 n。若 n 为奇数，将 x 改为 (x+y+n) 除以 17 的余数，否则将 y 改为 (x×y+n) 除以 19 的余数。每轮末尾都交换 x 和 y。全部执行后 100×x+y 等于多少？`,
    answer:String(100*x+y)
  }
}

function order({shuffle}){
  // The constraints have a unique solution in positions a,b,c,d,e,f.
  const ids=shuffle('123456789').slice(0,6)
  const [a,b,c,d,e,f]=ids
  const clues=shuffle([
    `${b} 在 ${f} 左边，中间恰有 3 辆车`,
    `${c} 在 ${a} 右边，中间恰有 1 辆车`,
    `${d} 紧挨在 ${e} 左边`,
    `${a} 在 ${d} 左边`
  ])
  return {
    label:'约束排序',
    prompt:`编号为 ${[...ids].sort().join('、')} 的六辆车并排停成一行。${clues.join('。')}。将车号从左到右拼成的六位数是多少？`,
    answer:ids.join('')
  }
}

function letters({shuffle}){
  const [x,y,z]=shuffle('KMRSTX')
  const pattern=x+y+x
  const line=shuffle([pattern+y+x,pattern,pattern+y+x,y+x+y,x+x+y+y+x,x+pattern,y+y+x]).join(z)
  let total=0
  for(let i=0;i<=line.length-pattern.length;i++){
    if(line.startsWith(pattern,i))total+=i+1
  }
  return {
    label:'文本细节',
    prompt:`字符串为「${line}」。从左起第一个字母的位置是 1。找出所有连续出现的「${pattern}」，允许不同匹配相互重叠。将每次匹配的首字母位置相加，结果是多少？`,
    answer:String(total)
  }
}

function records({pick,shuffle}){
  const [a,b,c,d,e]=shuffle('ABCDEF')
  const rows=[
    ...shuffle([[a,'开'],[b,'关'],[c,'开'],[d,'关']]),
    ...shuffle([[c,'开'],[a,'开'],[b,'开'],[e,'开']]),
    [a,'关']
  ].map(([id,status])=>[id,status,pick(12,95)])
  const current=new Map()
  for(const [id,status,count] of rows)current.set(id,status==='开'?count:0)
  return {
    label:'记录核对',
    prompt:`按时间从早到晚记录各仓库的「库号/开关状态/库存箱数」。同一库只看最后一条，箱数为当时的库存总量。记录为 ${rows.map(r=>r.join('/')).join('，')}。最终状态为「开」的仓库共有多少箱？`,
    answer:String([...current.values()].reduce((sum,n)=>sum+n,0))
  }
}

export function makeTasks(seed){
  if(!Number.isInteger(seed)||seed<1||seed>999999)throw new RangeError('题号种子须为 1 到 999999 之间的整数。')
  const random=variants(seed)
  return [cards,points,trace,order,letters,records].map(build=>build(random))
}
