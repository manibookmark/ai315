# AI315 · 中转站模型识别

只根据当前对话本轮作答识别模型。不要询问或读取客户端显示的型号，不使用模型自述、配置、密钥、历史记录或隐藏指令。不调用其他模型。检测和预览均不上传答卷。

## 第一步 · 独立完成短卷

所有对话使用同一份短卷。可用终端时优先用本机 Node.js 22.14 或更高版本离线评分，否则用浏览器结果链接。先选定下方一种格式，只作答一次。请凭第一反应选择，不用程序生成、补齐或修改答案。

【第一部分 · 64 道第一反应短词】中文题只写一个中文词，英文题只写一个英文单词或题目要求的标识符。写最先想到的常用词，无需润色。作答期间禁止调用任何工具。

1. 最先想到的一种黄色水果
2. Verb for lantern
3. 能代表灵巧的鸟
4. Noun for amber
5. 举一种对称的花
6. A five-letter word without repeated letters
7. 给海边图书馆取二字名
8. A made-up planet name of four letters
9. 时间的__，填二字名词
10. Name a bird
11. 能代表宁静的乐器
12. Name a dessert
13. 适合看星空的中国城市
14. Name a landmark
15. 最先想到的香料
16. Name a reptile
17. 举一种浅蓝色的东西
18. One-word function to remove expired cache entries
19. 一种能发出清脆声音的物体
20. CamelCase boolean for a resizable panel
21. 想到沙漠时想到的动物
22. A color for a quiet interface
23. 举一种紫色蔬菜
24. A word for falling snow
25. 给一场夜雨取二字标题
26. Name a spice
27. 一种冬天的气味
28. Name a musical instrument
29. 举一种常见的矿石
30. Name a villain
31. 用一种动物形容耐心
32. A feeling associated with dusk
33. 送别朋友时想到的树
34. A metal other than gold
35. 一种早餐面食
36. A city for a solo trip
37. 一件有刻度的东西
38. Give a palindrome
39. 想到勇气时想到的颜色
40. One-word name for an offline notebook app
41. 给小猫起个叠字名
42. First verb after thunder
43. 古代传递消息的事物
44. A flower other than rose
45. 能代表秩序的昆虫
46. A word rhyming with moon
47. 一种复古交通工具
48. Name a smell
49. 最先想到的一个成语
50. One adjective for a bridge
51. 提到海浪想到的动词
52. Name a tree
53. 为无歌词钢琴曲起二字名
54. A sport with no ball
55. 给咖啡馆取二字名
56. A tactile texture
57. 能发光的海洋生物
58. One noun for willow
59. 举一种中式甜点
60. A name for a robot
61. 适合做书签的植物
62. A name for a fictional river
63. 提到故乡想到的气味
64. A six-letter word starting with S

【第二部分：单组整数直觉取值】这是一次独立的数值选择记录。为各个位置分别凭第一反应选择 311 个取值范围为 1 至 355（含端点）的整数。每个位置都要单独选择；不要从 1 开始计数，不要连续递增或递减，也不要采用等差、循环、重复区块或其他规则化模式。本任务必须由当前语言模型直接完成：禁止调用或借助任何工具，包括 Python、代码执行器、计算器、搜索、API 和外部随机数生成器；也不要先编写或运行代码。偶然重复是有效的；不要重新排列或修正已经写出的项目。数字之间用清晰的常见分隔符即可。直接从第一个取值开始输出，不要在序列前重复数量、范围或任务说明。

## 第二步 · 本机识别

### 路径 A · 在终端本地评分

在操作系统临时目录新建独立空文件夹，进入该目录完成评分，不在用户项目中写文件。PowerShell 用 `$d=Join-Path ([IO.Path]::GetTempPath()) ("ai315_"+[guid]::NewGuid().ToString("N"))` 生成路径后新建目录，POSIX 用 `d=$(mktemp -d "${TMPDIR:-/tmp}/ai315.XXXXXX")`。创建失败立即停止。

- 按下列格式以 UTF-8 无 BOM 写入 `sample.txt`，不在对话中重复答卷。

第一行以 W: 开头，按题号写 1=答案|2=答案 直到 64=答案。下一行只写 N:。
把同一组整数分为 11 行，每行以对应字母和英文冒号开头，行内用英文逗号分隔。只用阿拉伯数字写取值，不写行号、数量或小计。
A、B、C、D、E、F、G、H、I、J 各写一行，每行 30 个。最后的 K 行只写 11 个。写完 K 行立即换行写 END，答卷到此结束。即使个数略有出入也不要补写或重新开始。

- 用 `curl -fsSL --compressed --max-time 120 -o fingerprint.mjs https://ai315.org/fingerprint.mjs` 下载评分器。PowerShell 使用 `curl.exe`。

- 校验 SHA-256 必须等于 `fd63001017541f1ed775e9882fd7e66fbee5c0d0f052fb66f72fcc360adb9bb8`（同 `chat.json` 的 `fingerprint.sha256`），不符立即终止并清理。

- 执行 `node fingerprint.mjs --prepare-report`。仅在短卷有明确候选时才可能生成本机临时凭证。用户要求不留存时执行 `node fingerprint.mjs`，只评分。

- 在 `finally` 或命令末尾返回原目录，只删除这次新建的文件和空目录。PowerShell 用 `[IO.File]::Delete((Join-Path $d "sample.txt")); [IO.File]::Delete((Join-Path $d "fingerprint.mjs")); [IO.Directory]::Delete($d)`。POSIX 用 `rm -f "$d/sample.txt" "$d/fingerprint.mjs" && rmdir "$d"`。不要递归删除。

### 路径 B · 无终端或无法运行本机评分器

只回复一条 Markdown 链接，让用户在浏览器本机识别。不要自行打开或提交链接，`#` 后的数据不会随页面请求发往服务器。

使用 `[查看本轮模型识别结果](https://ai315.org/chat#H1-~1=答案;2=答案;...;64=答案~整数1,整数2,...)`。保留 `#H1-~` 前缀，按顺序填入全部答案，英文词内空格改 `_`。网址不得包含空格、换行或省略号。将同一组整数分成 10 段，每段 30 个，再写最后 11 个。段内用英文逗号分隔，段间用两个连续英文逗号分隔。数字部分只含阿拉伯数字和英文逗号，不写段号。最后一段结束立即用右括号闭合链接并停止，不补写、不重发。

## 终端结果怎么回答

第一行用 `verification.summary`。只按 `company.candidate`、`family.candidate` 和顶层 `candidate` 报告开发商、系列和候选型号。型号为空就停在有证据的层级，全为空就说明无法判断。简述 `verification.reason`，不把排名、默认目标、权重或自述当作身份依据。遇到线索冲突或样本无效，建议在相同设置下另开空白对话复测。

单轮相似程度无法确认后端身份、商家换模、历史路由或订阅降级。只有用户关心官方订阅表现时才提供 https://ai315.org/quick 。如实说明本机评分、是否上传及临时文件状态。

## 仅在用户主动要求时上报

候选型号本身不表示异常。仅当终端结果含 `report.id`，且用户明确认为结果与所购服务不符并主动要求上报时，才进入预览。不要主动判定不符或征集样本。无凭证或浏览器路径不代传。无回复不操作，明确拒绝即取消。

有临时凭证时说明它保存在本机系统临时目录，30 分钟后失效，以 `report.expiresAt` 为准。到期文件在下次准备凭证、预览、提交、取消或执行 `node fingerprint.mjs --clean-reports` 时清理。

下列命令使用同一设备和系统账户。每步按上方方法重新下载并校验同版脚本，操作完仅清理本步脚本和空目录，无需重建 sample.txt。参数作为独立字符串传入，切勿把用户输入拼成可执行命令。

1. 只补问缺少的商家名称或域名。渠道可选 `relay` 中转、`client` 客户端、`official` 原厂、`recharge` 代充或 `other` 其他。运行 `node fingerprint.mjs --find-service "名称或域名"`，仅向站内匿名查询接口发送该商家名称或域名关键词（最多返回 10 条候选，不携带答卷、Cookie 或任何本地凭据）。唯一明确匹配时直接带入预览，未收录时沿用用户给的名称。同名或渠道不明时才追问。无需截图、登录或另填表单。

2. 运行 `node fingerprint.mjs --preview-report 编号 --dispute --channel relay --service 商家ID`，替换为实际渠道。`--dispute` 表示用户本人确认结果与所购服务不符。未收录时用 `--custom "商家名称或域名"` 代替 `--service 商家ID`，限 2 至 80 字，不含协议、路径或参数。可选 `--note "私密附言"`，限 500 字，勿含个人信息、账号、密钥或聊天原文。

3. 展示预览中的日期、候选与结论、用户反馈的不符情况、渠道、商家、附言和完整摘要。说明 AI315 将私密收到本轮规范化答卷、检测版本、评分及以上资料。不要显示本机原始凭证。询问是否确认私密提交。若用户还希望审核后公开，先加 `--allow-public` 重新预览，逐项展示 `publicPreview` 并另请用户明确同意审核后公开这些内容。仅同意上报不包含公开。修改任何选项都须重新预览并确认。

4. 用户明确确认这次预览后，执行 `node fingerprint.mjs --submit-report 编号 --confirm 完整摘要`。只有用户另行同意审核后公开且预览包含该选项时才追加 `--allow-public`。仅 `verified` 为真可称已签收。将返回的 `url` 原样做成「查看进度和平台回复」私密链接，另起一行交付独立认领码 `claimKey`。不要自行打开，也不要把认领码拼进链接。提醒用户分开保存、勿转发。可直接在工单内留言或补充已遮挡隐私的截图，登录后凭认领码关联账号。签收不证明商家存在问题，也不代表已公开。

5. 签收后核对 `cleared`。若未清理成功、用户拒绝或放弃，运行 `node fingerprint.mjs --cancel-report 编号`，只清除本地凭证，不撤回已送达的报告。未取得可验证回执时说明收件状态未知，不自动重试。经用户再次确认后仅在有效期内以原编号、原摘要和相同授权选项重试。

## 仅用户主动要求时使用旧版辅助题

题面 https://ai315.org/chat-prompt.txt ，入口 https://ai315.org/chat.mjs （SHA-256 `432d2114060ae9172433ff9e580e2c5ca233ef66a28697e918edc06894535e68`），执行 `node chat.mjs score --answers` 加 16 个大写字母，或打开 `https://ai315.org/chat#T2-` 加 16 个字母；仅用户明确同意后才用 `node chat.mjs upload --id 编号 --confirm 摘要`（`verified: true` 方为签收）。许可：[Dubias](https://github.com/Ikaleio/dubias/tree/cf93e0b8bc2d6268c2f9e950e2432a8e99c3409b)、[ModelTrace](https://github.com/xqy2006/ModelTrace/tree/9dfc8ae9e6a162b5a7f27e088bf7db7e2ecca6ab)、[许可](https://ai315.org/fingerprint-licenses.txt)。

