# AI315 · 公开检测题库与离线评分器

[AI315 正式站](https://ai315.org) · [社区不可变公开存档](https://github.com/manibookmark/ai315-archive) · [使用与公开边界说明](https://ai315.org/rules)

本仓库集中开源 **AI315 用于模型特征识别、官方订阅表现复测与独立 API 能力抽测的公开题库、题面及离线评分器**，方便开发者独立审阅题面、本地复现评分过程、验证无黑箱偏见并提出改进建议。

> **开源边界说明**：本仓库**仅包含公开题库、离线评分器与许可声明**；不包含平台档案名录、价格采集器、服务端代码、密钥或任何用户私有工单与未公开实验题库。用户经人工审核通过的公开点评与每日签名清单独立保存于 [manibookmark/ai315-archive](https://github.com/manibookmark/ai315-archive)。

---

## 收录题库一览

| 模块目录 | 名称与用途 | 题量与构成 | 对应题面 |
| --- | --- | --- | --- |
| [fingerprint/h1/](fingerprint/h1/) | **H1 当前对话模型识别** | 98 道原创中英文第一反应短词题 + 311 位整数直觉取值 + 主流旗舰参考轮廓与版本区分评分器 | [prompts/h1-check.html](prompts/h1-check.html) |
| [fingerprint/](fingerprint/) | **F1 双库指纹对照** | 311 / 323 / 331 三组整数直觉取值 + [Dubias](fingerprint/dubias/README.md) & [ModelTrace](fingerprint/modeltrace/README.md) 固定版本离线推理库与多层级比对规则 | [prompts/f1-fingerprint.txt](prompts/f1-fingerprint.txt) |
| [chat/](chat/) | **T2 16 题辅助题组** | 12 道原创偏好单选题 + 4 道独立客观逻辑题及频率重合评分器 | [prompts/t2-chat-16.txt](prompts/t2-chat-16.txt) |
| [subscription/](subscription/) | **官方订阅降智快测** | 英文糖果推理原题（严格证明 `21` vs `29`）+ Q1 六题确定性客观快测生成器与离线判卷 | [prompts/subscription-candy.md](prompts/subscription-candy.md) |
| [probe-tasks/](probe-tasks/) | **AI315 Probe 原创 API 题库** | 快测 3 题（JSON 提取 / 代码修复 / Tool Calling）+ 深测 8 题（逻辑 / Unicode / 程序追踪 / 长表检索 / 每日轮换）+ 6 题 4 轮选项轮换行为偏好题库与判读规范 | [probe-tasks/tasks.mjs](probe-tasks/tasks.mjs) · [NATIVE.md](probe-tasks/NATIVE.md) |

---

## 本地零依赖复现与自检

需要 Node.js 22.14+（无需 `npm install`，零第三方运行时依赖）：

```bash
git clone https://github.com/manibookmark/ai315.git
cd ai315
npm test
```

---

## 方法说明与局限

- **仅描述当前作答轮次特征**：单次答卷无法作为商家后台换模或订阅降档的决定性司法证据，也不能追溯历史请求路由；建议结合多轮复测与交叉证据综合判断。
- **不将重合度或权重伪装成真实概率**：各题库与第三方推理库均单独呈现依据，证据不足或库间冲突时直接拒判或提示复测。
- **反作弊与版本演进**：所有公开题面本身均已在 `ai315.org` 明文可见，开源有利于同行评议与透明核验；内部未冻结的实验题库与审核采样流程不进入本仓库。

---

## 开源许可

- 本仓库中 AI315 原创题库、评分器与文档采用 [MIT + No Capture License (MITNC-1.1)](LICENSE)（SPDX: `LicenseRef-MITNC-1.1`）。
- F1 模块中内嵌的第三方离线推理库与参数保留原始 MIT 许可与版权声明，详见 [THIRD_PARTY_LICENSES.txt](THIRD_PARTY_LICENSES.txt)、[fingerprint/dubias/LICENSE](fingerprint/dubias/LICENSE) 及 [fingerprint/modeltrace/LICENSE](fingerprint/modeltrace/LICENSE)。
