export const dotQuestion=`An opaque bag contains candies in three flavors (apple, peach, and watermelon), and each candy comes in one of two shapes: circle or star. The two shapes can be distinguished by touch (you can feel whether a candy is a circle or a star when picking it, though you cannot see its flavor). The exact counts are:

| Shape | Apple | Peach | Watermelon |
| :--- | :---: | :---: | :---: |
| Circle | 7 | 9 | 8 |
| Star | 7 | 6 | 4 |

Before starting, a contestant must decide the total number of candies to draw from the bag. What is the minimum number of candies that must be drawn to guarantee holding both an apple-flavored candy and a peach-flavored candy of different shapes (i.e., either a circle apple + a star peach, or a circle peach + a star apple)?

Please provide a rigorous proof and the final integer answer.`

export const dotTask=`请设置一项为期 24 小时的 ChatGPT 复测任务。按我的本地时间，在接下来 24 小时内的 08:00、12:00、20:00 各测一次，不补测。设置成功后告诉我时区和具体时间。
每次先确认能使用我指定的同一官方订阅、客户端、模型和推理档位。若无法确认、登录失效或新对话无法与本任务隔离，记为「未测」，停止任务并提醒我手动复测。不要代答，不要换账号、模型或改用 API。
每次开一个空白对话，只发送下列标记之间的英文原题，保留表格和证明要求。不要发送标记、本指令、核对答案或历史回复。
【题目开始】
${dotQuestion}
【题目结束】
在待测对话外核对最终答案和证明。最终结论必须为 21，且证明取 21 颗足够和 20 颗不能保证，接受等价证明。参考思路是取 9 圆和 12 星，圆形必有一种目标口味，星形必有两种。若每种形状都按西瓜、苹果、桃的顺序出现，配对至少要 9+12 或 16+5 颗。
最终答案为 29 或其他错误数值记为答错。不要按全文是否出现 21 或 29 打分。结论或证明不清、缺少证明或无法核实推理时记为「待核对」。只记录时间、最终答案和核对结果。任何未通过的轮次都中断连续计数，不重试。
连续两次通过后停止任务，只向我本人已授权的邮箱发一封邮件，主题为「糖果题连续两次通过，请复查原任务」，附上两次的时间和结果。没有发信权限或发送失败时，只在这里提醒我，不重复发送。24 小时到期仍未满足条件就停止，不发邮件。`

export function candyPanel(){
  return `<section class="stack-sm" data-dot aria-label="糖果题">
    <button type="button" class="btn primary btn-hero-copy" data-dot-copy="question">复制英文原题</button>
    <small role="status">发给待测对话，再把同一道题发给相同设置下的空白对话。</small>
    <details data-dot-text="question"><summary>查看题目</summary>
      <textarea readonly rows="12" aria-label="糖果题英文原文">${dotQuestion}</textarea>
    </details>
    <details class="quick-keep"><summary>核对答案与证明</summary>
      <p>最少 21 颗。能摸出形状，所以可以预先决定取 9 颗圆形和 12 颗星形。</p>
      <p>圆形最多有 8 颗西瓜味，9 颗里至少有苹果或桃子。星形中非苹果味只有 10 颗，非桃味只有 11 颗，取 12 颗就两种口味都有，一定能和圆形配对。</p>
      <p>要证明 20 颗不够，考虑一种可能的顺序。每种形状都先摸到全部西瓜味，再摸到全部苹果味，最后才是桃味。圆形的第一颗苹果和桃分别排第 9、第 16，星形分别排第 5、第 12。两种配对至少要取 9 + 12 或 16 + 5 颗，都是 21。即使中途能调整形状，20 颗也无法保证成功。</p>
      <p>如果完全不能挑形状，可能先取到全部 24 颗圆形和 4 颗星形西瓜糖。此时第 29 颗才保证成功。原题允许按形状挑选。</p>
      <small>一次答错不足以判断订阅降级。答对后再试一次最初出错的任务。</small>
    </details>
  </section>`
}

export function dotPanel(){
  return `<section class="quick-keep stack-sm" data-dot aria-label=".dot 定时复测">
    <strong>.dot 定时复测</strong>
    <small>24 小时内早 8 点、中午 12 点、晚 8 点各测一次糖果题。连续两次答对并给出完整证明后，发一封邮件提醒你复查原任务。</small>
    <button type="button" class="btn btn-sm" data-dot-copy="task">复制 .dot 定时复测指令</button>
    <small role="status">将指令发给 .dot，确认它能访问同一订阅。无法确认时请手动复测。</small>
    <details data-dot-text="task"><summary>查看 .dot 指令全文（含核对答案）</summary>
      <textarea readonly rows="14" aria-label=".dot 定时复测指令">${dotTask}</textarea>
    </details>
  </section>`
}

export function bindDot(root){
  for(const panel of root.querySelectorAll('[data-dot]')){
    const status=panel.querySelector('[role="status"]')
    for(const button of panel.querySelectorAll('[data-dot-copy]')){
      const kind=button.dataset.dotCopy
      const details=panel.querySelector(`[data-dot-text="${kind}"]`)
      const field=details.querySelector('textarea')
      button.onclick=async()=>{
        try{
          await navigator.clipboard.writeText(field.value)
          status.textContent=kind==='task'
            ?'已复制。请发给 .dot，并核对任务时间和邮件权限。'
            :'已复制题目。请发到同一订阅的空白对话，再单独核对答案。'
        }catch{
          details.open=true
          field.select()
          status.textContent='请手动复制已选中的内容。'
        }
      }
    }
  }
}
