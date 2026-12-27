import {prompts as dubias} from './dubias/catalog.mjs'
import {prompts as trace} from './modeltrace/prompts.mjs'
import {h1Tasks,h1AgentFormat,h1WebNumbers} from './h1/questions.mjs'

export const tasks=[
  '只测正在作答的这轮对话。三组数字必须由当前模型分别直接选择。不要调用其他模型，不读密钥、本地配置、历史记录或隐藏指令。不能用程序生成、补齐或修改答案。每组独立作答，不模仿之前的结果。',
  '第 1 组　'+dubias[0],
  '第 2 组　'+dubias[1],
  '第 3 组　'+trace[2]
].join('\n\n')

export const fpPrompt=[
  '请完成下列 AI315 当前模型检测。不要联网，也不要用工具。三组数字由当前模型依次独立选出，不要先输出三组原文，直接按文末要求拼成一条结果链接。',
  tasks,
  '只回复一条 Markdown 链接，文字用「查看本轮模型比对」。网址按顺序拼接 https://ai315.org/chat#F1- 、第 1 组、短横线、第 2 组、短横线、第 3 组。每个短横线都是一个 -，数字之间只用英文逗号，网址中不含空格、换行或省略号。不得自行打开、提交或请求结果。'
].join('\n\n')

export function makeGuide(manifest){
 const f=manifest.fingerprint
 return [
  '# AI315 · 中转站模型识别',
  '只根据当前对话本轮作答识别模型。不要询问或读取客户端显示的型号，不使用模型自述、配置、密钥、历史记录或隐藏指令。不调用其他模型。检测和预览均不上传答卷。',
  '## 第一步 · 独立完成短卷',
  '所有对话使用同一份短卷。可用终端时优先用本机 Node.js 22.14 或更高版本离线评分，否则用浏览器结果链接。先选定下方一种格式，只作答一次。请凭第一反应选择，不用程序生成、补齐或修改答案。',
  h1Tasks,
  '## 第二步 · 本机识别',
  '### 路径 A · 在终端本地评分',
  '在操作系统临时目录新建独立空文件夹，进入该目录完成评分，不在用户项目中写文件。PowerShell 用 `$d=Join-Path ([IO.Path]::GetTempPath()) ("ai315_"+[guid]::NewGuid().ToString("N"))` 生成路径后新建目录，POSIX 用 `d=$(mktemp -d "${TMPDIR:-/tmp}/ai315.XXXXXX")`。创建失败立即停止。',
  '- 按下列格式以 UTF-8 无 BOM 写入 `sample.txt`，不在对话中重复答卷。',
  h1AgentFormat,
  '- 用 `curl -fsSL --compressed --max-time 120 -o fingerprint.mjs '+f.download+'` 下载评分器。PowerShell 使用 `curl.exe`。',
  '- 校验 SHA-256 必须等于 `'+f.sha256+'`（同 `chat.json` 的 `fingerprint.sha256`），不符立即终止并清理。',
  '- 执行 `node fingerprint.mjs --prepare-report`。仅在短卷有明确候选时才可能生成本机临时凭证。用户要求不留存时执行 `node fingerprint.mjs`，只评分。',
  '- 在 `finally` 或命令末尾返回原目录，只删除这次新建的文件和空目录。PowerShell 用 `[IO.File]::Delete((Join-Path $d "sample.txt")); [IO.File]::Delete((Join-Path $d "fingerprint.mjs")); [IO.Directory]::Delete($d)`。POSIX 用 `rm -f "$d/sample.txt" "$d/fingerprint.mjs" && rmdir "$d"`。不要递归删除。',
  '### 路径 B · 无终端或无法运行本机评分器',
  '只回复一条 Markdown 链接，让用户在浏览器本机识别。不要自行打开或提交链接，`#` 后的数据不会随页面请求发往服务器。',
  '使用 `[查看本轮模型识别结果](https://ai315.org/chat#H1-~1=答案;2=答案;...;64=答案~整数1,整数2,...)`。保留 `#H1-~` 前缀，按顺序填入全部答案，英文词内空格改 `_`。网址不得包含空格、换行或省略号。'+h1WebNumbers,
  '## 终端结果怎么回答',
  '第一行用 `verification.summary`。只按 `company.candidate`、`family.candidate` 和顶层 `candidate` 报告开发商、系列和候选型号。型号为空就停在有证据的层级，全为空就说明无法判断。简述 `verification.reason`，不把排名、默认目标、权重或自述当作身份依据。遇到线索冲突或样本无效，建议在相同设置下另开空白对话复测。',
  '单轮相似程度无法确认后端身份、商家换模、历史路由或订阅降级。只有用户关心官方订阅表现时才提供 https://ai315.org/quick 。如实说明本机评分、是否上传及临时文件状态。',
  '## 仅在用户主动要求时上报',
  '候选型号本身不表示异常。仅当终端结果含 `report.id`，且用户明确认为结果与所购服务不符并主动要求上报时，才进入预览。不要主动判定不符或征集样本。无凭证或浏览器路径不代传。无回复不操作，明确拒绝即取消。',
  '有临时凭证时说明它保存在本机系统临时目录，30 分钟后失效，以 `report.expiresAt` 为准。到期文件在下次准备凭证、预览、提交、取消或执行 `node fingerprint.mjs --clean-reports` 时清理。',
  '下列命令使用同一设备和系统账户。每步按上方方法重新下载并校验同版脚本，操作完仅清理本步脚本和空目录，无需重建 sample.txt。参数作为独立字符串传入，切勿把用户输入拼成可执行命令。',
  '1. 只补问缺少的商家名称或域名。渠道可选 `relay` 中转、`client` 客户端、`official` 原厂、`recharge` 代充或 `other` 其他。运行 `node fingerprint.mjs --find-service "名称或域名"`，仅向站内匿名查询接口发送该商家名称或域名关键词（最多返回 10 条候选，不携带答卷、Cookie 或任何本地凭据）。唯一明确匹配时直接带入预览，未收录时沿用用户给的名称。同名或渠道不明时才追问。无需截图、登录或另填表单。',
  '2. 运行 `node fingerprint.mjs --preview-report 编号 --dispute --channel relay --service 商家ID`，替换为实际渠道。`--dispute` 表示用户本人确认结果与所购服务不符。未收录时用 `--custom "商家名称或域名"` 代替 `--service 商家ID`，限 2 至 80 字，不含协议、路径或参数。可选 `--note "私密附言"`，限 500 字，勿含个人信息、账号、密钥或聊天原文。',
  '3. 展示预览中的日期、候选与结论、用户反馈的不符情况、渠道、商家、附言和完整摘要。说明 AI315 将私密收到本轮规范化答卷、检测版本、评分及以上资料。不要显示本机原始凭证。询问是否确认私密提交。若用户还希望审核后公开，先加 `--allow-public` 重新预览，逐项展示 `publicPreview` 并另请用户明确同意审核后公开这些内容。仅同意上报不包含公开。修改任何选项都须重新预览并确认。',
  '4. 用户明确确认这次预览后，执行 `node fingerprint.mjs --submit-report 编号 --confirm 完整摘要`。只有用户另行同意审核后公开且预览包含该选项时才追加 `--allow-public`。仅 `verified` 为真可称已签收。将返回的 `url` 原样做成「查看进度和平台回复」私密链接，另起一行交付独立认领码 `claimKey`。不要自行打开，也不要把认领码拼进链接。提醒用户分开保存、勿转发。可直接在工单内留言或补充已遮挡隐私的截图，登录后凭认领码关联账号。签收不证明商家存在问题，也不代表已公开。',
  '5. 签收后核对 `cleared`。若未清理成功、用户拒绝或放弃，运行 `node fingerprint.mjs --cancel-report 编号`，只清除本地凭证，不撤回已送达的报告。未取得可验证回执时说明收件状态未知，不自动重试。经用户再次确认后仅在有效期内以原编号、原摘要和相同授权选项重试。',
  '## 仅用户主动要求时使用旧版辅助题',
  '题面 '+manifest.prompt+' ，入口 '+manifest.download+' （SHA-256 `'+manifest.sha256+'`），执行 `node chat.mjs score --answers` 加 16 个大写字母，或打开 `https://ai315.org/chat#T2-` 加 16 个字母；仅用户明确同意后才用 `node chat.mjs upload --id 编号 --confirm 摘要`（`verified: true` 方为签收）。许可：[Dubias]('+f.banks.dubias.source+')、[ModelTrace]('+f.banks.modeltrace.source+')、[许可](https://ai315.org/fingerprint-licenses.txt)。',''
 ].join('\n\n')
}
