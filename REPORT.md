# Portau 必胜指导数据集 — 口径与覆盖率报告

> 更新：2026-12-19（500M 档接入后；2.5B 档进行中）

## 1. 口径（2026-12 修正版）

- **有序手牌**：手牌数组顺序 = 发牌/抽牌顺序。`DealInitialCards` 交替发牌（`table.remove(deck)` 从牌堆尾取），抽牌/换牌一律 `table.insert(hand, card)` **追加到末尾**；全程不 `table.sort`。
- **AI 选牌**：`TauPokerAI.SelectNextAction` 遍历 `CalculateCardsUtilityWeights(core:Hand(OPPONENT))`，用严格 `>` 取最大 —— **并列时取手牌数组中靠前的那张**（不是点数最小）。AI 脚本无随机；随机只在 `TauPokerCore` 的洗牌/抽牌。
- **计分**：`suitInfluencesScore` 未启用 → 仅 7 / 4 / 2（中间/两端/其他），换牌 -1，抢鬼 0。
- **键**：`起始点数|有序手牌A|有序手牌B|起始花色|A花色串|B花色串`
  （A/B 按手牌串排序；花色串为每张牌的花色数字，鬼为 0）。
- 在该口径下：999,999 个种子 → **37,964 个开局类**，且**每类的 47 张抽牌点数序列唯一**（有花色即可消歧；只看点数会有 1,953 个类抽牌序不唯一）。
- **局面**：37,964 类 × 4（我方是 A/B × 谁先手）= **151,856** 个起始局面（对称类只算 1 个归属）。

## 2. 求解器

- 原生 C++：`tools/native/solver_native8.exe`（有序手牌：`insertCard` 改为追加；`bestPlay` 并列取数组靠前者；`s` 状态哈希含手牌顺序）。
- 正确性交叉验证：修正 sit 输入后，30k 档结果与 JS 参考实现（排序口径 30k 档：42,057/92,651）在旧数据集上仅差 11 条；有序数据上没有 JS 参考实现。
- 档位阶梯：每档只重跑上一档 unknown，预算 30k → 20M → 100M → 500M → 2.5B → …

## 3. 各档结果（有序口径，分母 151,856）

| 档位 | 处理局面 | 本档 W | 本档 U | 本档 L |
|---|---:|---:|---:|---:|
| 30k | 151,856 | 59,615 | 92,241 | 0 |
| 20M | 92,063（+178 未记录） | 64,486 | 27,577 | 0 |
| 100M | 27,755 | 8,632 | 19,123 | 0 |
| 500M | 19,123 | 7,264 | 11,859 | 0 |
| **累计** | — | **139,997 (92.19%)** | **11,859 (7.81%)** | **0** |

- 必胜指导覆盖率：**139,997 / 151,856 = 92.19%**（每个 W 局面都带完整指导线路）。
- **L = 0** 表示"预算内没有证出必胜"，不是"必输"；W 只需找到一条必胜线（OR 易得），证否要穷尽（难）。
- 已知瑕疵：20M 档因中途重写 pending 文件，178 个 30k-unknown 局面没有 20M 记录（顺延为 unknown，已在后续档位重跑）；100M/500M 档存在少量重复记录（按局面去重后统计）。

## 4. 指导数据格式（`data/idx/bNN.json`）

每条记录：
```json
{ "d": "47位抽牌点数(0-9,A-D=10-13)", "s": "4格判定 W/U/L/-", "c": 种子数,
  "g": ["4个首手动作", ...], "t": ["4条完整指导线路", ...] }
```
- `t[i]` 形如 `p4,P2,p5,...|2~30:t1>p5,P3,...`：
  - `,` 分隔主线（大写=我方、小写=对手动作；`p`出牌 `w`出鬼 `s`抢鬼 `t`换牌 `e`过 `r`重抽）；
  - `|` 后是随机分支：`步下标~概率:动作>接着的线路`。
- `s` 的 4 格顺序：`[我方=A/先手, 我方=A/后手, 我方=B/先手, 我方=B/后手]`。

## 5. 复现

```
cd D:\Dev\protau-ai
node tools\build_seed_index_ord2.cjs        # 有序+花色索引（37,964 类）
node tools\make_sit_ord.cjs                 # 151,856 局面 + sit
node tools\run_guide_sweep8.cjs 24 30000 tools/out/winrate_tiers/all_sit_ord.txt tools/out/winrate_tiers/guide8_b30000 1000000
node tools\gen_pending_ord.cjs              # 取 unknown → pending_ord_sit.txt
node tools\run_guide_sweep8.cjs 24 20000000 tools/out/winrate_tiers/pending_ord_sit.txt tools/out/winrate_tiers/guide8_b20000000 1000000
# ... 依次 100M / 500M / 2.5B
node tools\agg_guide_ord.cjs
node tools\build_web_data_ord.cjs
node tools\build_web_progress_ord.cjs
cd D:\Dev\portau-win-data; git add -A; git commit -m "接入 <档位>"; git push
```

## 6. 待办

- 2.5B 档（11,859 个 unknown）在跑，跑完后按上面流程接入；
- 之后视 U 的余量再决定是否继续 12.5B / 62.5B 等档位；
- 网页侧：花色缺失时按"候选类 + 用户点选实际分叉"的交互（目前要求花色填全）。
