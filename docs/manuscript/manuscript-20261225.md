---
title: 261225
created: 2026-12-25
status: draft
last_modified: 2026-12-25 07:30:27
kind: manuscript
---

---

#coding #design #opensource

本地 mirror、sync state、queue 文件、执行结果。

queue 的来源、execute.yml、execute.md.

## ghfs

很复杂这个数据模型。我尝试把它拆一下。

首先，ui 操作是映射到 execute.yml 中的，这一步是应该是无歧义的，
从确定的 initial state 改为确定的 desire state。
