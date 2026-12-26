# ModelTrace 静态版适配

来源为 [xqy2006/ModelTrace](https://github.com/xqy2006/ModelTrace/tree/9dfc8ae9e6a162b5a7f27e088bf7db7e2ecca6ab)，固定提交 `9dfc8ae9e6a162b5a7f27e088bf7db7e2ecca6ab`。版权归 xqy2006，随包保留 [MIT 许可](LICENSE)。以下文件按原始字节保存，SHA-256 记录在 [适配器](index.mjs) 和 [离线检查](index.test.mjs)。

| 上游路径 | 本地文件 | 作用 |
| --- | --- | --- |
| static/data/unified_bank.json | unified_bank.json | 完整 v6 静态指纹库，含未知来源参数 |
| static/fingerprint-core.js | fingerprint-core.js | 数字解析、特征计算、权重及拒判 |
| static/challenge-browser.js | challenge-browser.js | 题面抽样模板原件，供核对 |
| LICENSE | LICENSE | 第三方许可 |

## 比较和限制

AI315 选用了上游题面生成器可产生的三道题。[prompts.mjs](prompts.mjs) 将长度固定在 311、323、331，使网页、终端和离线评分器保持一致。数字范围为 1 至 355。两套方法可共用这组答卷，彼此的得分不可直接相加。模型在同一对话连续作答时可能受到上下文影响。

每组采用上游解析器及至少 55% 的有效长度要求。为控制解析和特征计算的开销，每组输入上限为 8192 字符、512 个有效整数。完全重复的有效序列拒收。只获得一至两组有效作答会显示排序，候选留空。三组全部有效时沿用上游默认平衡档，首位权重至少为 0.46，且须达到次位的 1.65 倍、未知来源的 1.4 倍。

返回的 `ranking[].score` 对应上游 `probability`，与 `unknown` 一同归一化。排序首位在拒判时仍可能有较高的库内相对权重。只有 `candidate` 表示通过筛选的候选，无法认证某次历史请求的实际路由。模型标签、参考来源、采样条件均沿用上游记录，未经 AI315 独立认证。详细限制见[上游说明](https://github.com/xqy2006/ModelTrace/blob/9dfc8ae9e6a162b5a7f27e088bf7db7e2ecca6ab/README.md)。

## 复现

日常构建不下载文件，不访问上游 API。需要复核资源时，从空目录依次下载原件，检查散列与上述固定值相同后再使用。

```powershell
$base = 'https://raw.githubusercontent.com/xqy2006/ModelTrace/9dfc8ae9e6a162b5a7f27e088bf7db7e2ecca6ab/'
foreach ($path in @('LICENSE','static/fingerprint-core.js','static/challenge-browser.js','static/data/unified_bank.json')) {
    $name = [System.IO.Path]::GetFileName($path)
    if (Test-Path -LiteralPath $name) { throw '请选择空目录' }
    Invoke-WebRequest -Uri ($base + $path) -OutFile $name
    Get-FileHash -LiteralPath $name -Algorithm SHA256
}
```

在 `platform` 目录用 `node --test fingerprint/modeltrace/index.test.mjs` 检查适配器与上游原函数对同一组合成输入的数值和拒判结果。此检查不衡量识别准确率。更新上游提交时应逐项复核许可、网络与本地访问、题面、模型范围、参数兼容性及拒判条件，再变更散列与离线用例。
