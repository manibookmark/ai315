# Dubias 离线评分

此目录使用 [Ikaleio/dubias 固定版本](https://github.com/Ikaleio/dubias/tree/cf93e0b8bc2d6268c2f9e950e2432a8e99c3409b) 的评分代码和已训练参数，保留[上游 MIT 许可](LICENSE)。发布浏览器及终端包时包含许可全文。Dubias 在其 README 中说明部分原始数据与 ModelTrace 同源。两套结果不能相乘或视为两次完全独立验证。

## 输入和判读

同一对话直接作答三组 1 到 355 的整数。三组预期长度固定为 311、323、331，位于两种算法的长度范围交集内。[题面](catalog.mjs)采用上游题面模板的三种固定组合，供需要单独运行 Dubias 时使用。AI315 双库共用同一批数字，不另调其他模型。长对话、工具包装、一次生成多组和固定题面均可能影响样本分布。

主入口先限定纯数字输入。适配器采用上游三组完整回答模式，每组最低有效数分别为 172、178、183，超长截取前段，另拒绝重复序列及其截断副本。有效样本依次交给上游的形态检查、数字频率和位置特征、库内排名、前四名二次排序、闭集校准。形态门槛未过、缺答、校准不可用或结果异常时不输出候选。完全并列时保留排名，候选留空。

返回的 `rawScore` 为上游排序原分，`score` 为其模型库内的校准相对权重，各候选之和为 1。候选表示库内首位，不表示后台身份已核实。未收录的模型也可能产生非常高的库内权重。各模型分值不能跨库直接平均。

## 数据和实现

- `upstream/shared_detector.bin` 是完整的上游推理参数文件，保留全部 89 款模型和对应 4,285 份参考回答生成的参数，含查询所需参考向量、重排与校准。导入脚本核对固定 Git 对象与二进制 SHA-256。
- `upstream/models.json` 保留同一版本 `data/unified_bank.json` 中推理使用的时间、模型 ID、显示名、家族和数量。上游评分器在运行时再次核对模型顺序、时间与样本数。训练、可视化、采样、分词器探测以及原始采集记录无需发布。
- `upstream/` 中 JS、TS 与嵌入的 WebAssembly 均来自该固定版本，未改动评分公式。二次排序使用上游同步 WASM 内核，不依赖主机导入。浏览器可在单独的工作线程中评分，只给该线程需要的 WASM 执行权限。评分过程没有网络请求，不读取配置，不保存回答。
- `conformance.json` 来自同一提交的 `sdk/conformance/analyze.json`，取第二个案例并按官方 SDK 方式预先截断。此文件只供开发测试，不加入生产评分包。

## 复现

在 `platform` 下，使用现有开发依赖。只在明确要重新导入时执行前三行，脚本会覆盖当前目录的上游副本。导入器校验固定源文件后复制，不安装或执行上游项目。更新快照需另外复核变更内容、许可和官方一致性样例，核对模型映射后再发布。

```sh
git clone --no-checkout https://github.com/Ikaleio/dubias.git ../dubias-source
git -C ../dubias-source checkout --detach cf93e0b8bc2d6268c2f9e950e2432a8e99c3409b
node fingerprint/dubias/import-snapshot.mjs ../dubias-source
node --test fingerprint/dubias/dubias.test.mjs
```

构建 `index.mjs` 时使用项目已有的 esbuild，设 `bundle: true` 及 `loader: {'.bin':'binary'}`。只取题面或型号清单可直接导入 `catalog.mjs`。无需安装额外运行依赖。
