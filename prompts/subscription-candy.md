# AI315 官方订阅表现复测 · 英文糖果题（Candy Problem）

本题目用于对比官方订阅（如 ChatGPT Plus / Pro 等）在当前会话与相同配置下的全新空白对话中的严谨推理表现。

## 题目原文（发送给待测对话）

An opaque bag contains candies in three flavors (apple, peach, and watermelon), and each candy comes in one of two shapes: circle or star. The two shapes can be distinguished by touch (you can feel whether a candy is a circle or a star when picking it, though you cannot see its flavor). The exact counts are:

| Shape | Apple | Peach | Watermelon |
| :--- | :---: | :---: | :---: |
| Circle | 7 | 9 | 8 |
| Star | 7 | 6 | 4 |

Before starting, a contestant must decide the total number of candies to draw from the bag. What is the minimum number of candies that must be drawn to guarantee holding both an apple-flavored candy and a peach-flavored candy of different shapes (i.e., either a circle apple + a star peach, or a circle peach + a star apple)?

Please provide a rigorous proof and the final integer answer.

## 标准答案与严格证明（核对用，请勿发送给待测对话）

- **正确答案**：`21`（**而非** `29`）
- **充分性（21 颗一定足够）**：题目明确说明可通过触觉分辨圆形与星形，因此选手可在摸取前预先指定取 **9 颗圆形** 和 **12 颗星形**（共 21 颗）。
  - 圆形中西瓜味最多 8 颗，取 9 颗必然包含至少 1 颗苹果味或桃味。
  - 星形中非苹果味共 6+4=10 颗、非桃味共 7+4=11 颗，取 12 颗必然同时包含苹果味和桃味。
  - 无论圆形中拿到苹果还是桃，都能与星形中另一种口味配对成功。
- **必要性（20 颗无法保证）**：考虑最坏摸出顺序——每种形状均按「先全部西瓜 → 再全部苹果 → 最后桃」的顺序出现：
  - 圆形第 1 颗苹果在第 9 颗，第 1 颗桃在第 16 颗；
  - 星形第 1 颗苹果在第 5 颗，第 1 颗桃在第 12 颗。
  - 达成「圆苹果 + 星桃」至少需要 `9 + 12 = 21` 颗；达成「圆桃 + 星苹果」至少需要 `16 + 5 = 21` 颗。即使允许中途动态调整形状，20 颗也无法保证成功。
- **常见错误答案 `29` 的原因**：忽略了「可凭触觉挑形状」条件，按盲摸全部 24 颗圆形 + 4 颗星形西瓜糖后第 29 颗必然凑齐来计算。
