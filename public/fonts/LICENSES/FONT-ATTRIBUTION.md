本次界面更新在标题、品牌与图鉴题注中保留「小歪同学」。正文、价格与操作使用设备系统字体，不再请求外部字体。以下为原素材包随附字体来源与旧版使用记录。

# 万物藏（AllVault）字体授权与来源说明

本项目严格遵守开源字体许可协议，不使用任何未获授权的商业字库（不含喜茶灵感体 / 中式灵感体等任何喜茶专属字体）。

## 1. 全站主字体库：小歪同学（Xiaowai Tongxue 1.000）
- **用途**：全站所有文字统一采用「小歪同学」双字重字库（开启 OpenType `calt` 叠字上下文替换）：
  - **粗笔（Bold 700 / 映射到 600–900）**：页面主标题、核心数字估值、列表项主名称、分区标题与强提示。
  - **细笔（Regular 400 / 映射到 100–500）**：全部正文段落、列表次级元信息、空间坐标、按钮、导航标签、表单控件、空状态文案与英文落款。
- **本地文件**：
  - `/fonts/XiaowaiTongxue-Regular.woff2`（细笔 Regular）
  - `/fonts/XiaowaiTongxue-Bold.woff2`（粗笔 Bold）
- **授权协议**：文鼎公众授权书（Arphic Public License, APL）
  - 简体中文全文：`public/fonts/LICENSES/APL/zh_CN.UTF-8/ARPHICPL.TXT`
  - 英文全文：`public/fonts/LICENSES/APL/english/ARPHICPL.TXT`
  - 原包说明：`public/fonts/LICENSES/XiaowaiTongxue-README.txt`
- **版权与修改声明（按 APL 要求原文保留）**：
  > Copyright (C) 1999 Arphic Technology Co., Ltd.
  > Modified 2026-12-19 from Make Me a Hanzi graphics.txt (Arphic PL KaitiM GB and Arphic PL UKai). Reconstructed and reshaped stroke skeletons, redrew selected Han characters, added Latin, numbers, punctuation, drawings and contextual alternates, and generated new handwriting outlines in two weights. Redistributed under the Arphic Public License, without warranty.
  >
  > 汉字笔画数据来自 Make Me a Hanzi 项目的 graphics.txt，源自 Arphic PL KaitiM GB 及 Arphic PL UKai（https://github.com/skishore/makemeahanzi）。2026 年 12 月 19 日重新构造笔画中线和书写轮廓，绘制部分汉字、拉丁字母、数字和涂鸦，增加叠字替换，生成两种字重，命名为「小歪同学」。本字体与喜茶品牌无官方关联。

## 2. 生僻字符兜底字体：思源黑体（Noto Sans SC）
- **用途**：仅作为字体回退链（Fallback），用于承接「小歪同学」9,565 字覆盖范围之外的极少数特殊符号（如 `℃`、`㎡`、`•`），避免出现缺字方框。
- **授权协议**：SIL Open Font License 1.1（OFL-1.1）
  - 许可证原文：`public/fonts/LICENSES/OFL-1.1.txt`
- **版权归属**：Copyright 2014–2024 Adobe / Google（Noto Sans CJK SC）
