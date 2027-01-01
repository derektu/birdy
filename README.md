# Birdy

Birdy 是鳥類照片的 culling app，目標是在 Mac 與 Windows 上執行，照片在本機離線處理。

拍鳥常常全程開連拍，一趟回來就是幾千張照片。Birdy 要幫忙很快選完：

- **直接讀取 RAW**：至少支援 Canon EOS R5 Mark II、OM SYSTEM OM-1、Sony RX10 V、Sony α7R VI 與 Sony α1 II。
- **判斷鳥眼合焦**：找出焦點真的在鳥眼上的照片。
- **連拍選片**：把連拍歸成一組，挑出其中最好的。
- **快速操作**：為大量連拍照片設計便捷的選片介面。

## 目前狀態

專案在研究階段，還沒有程式碼。語言、UI 框架、RAW 解碼器與偵測模型都還沒選定。

## 文件

| 文件 | 內容 |
| --- | --- |
| [專案說明](docs/project.md) | 產品目標、支援相機、照片處理、研究紀錄規則與看板 |
| [程式規範](docs/code-guidelines.md) | 模組與目錄的原則、Python 與 TypeScript 的寫法 |
| [Agent 規則](AGENTS.md) | AI agent 在這個 repo 工作的方式 |

`docs/research/` 是研究與實驗文件，內容會隨研究進展變動，不是定案的規格：

| 文件 | 內容 |
| --- | --- |
| [技術研究](docs/research/technical-research.md) | RAW、AF Metadata、鳥類偵測與清晰度評估 |
| [RAW 函式庫研究](docs/research/cross-platform-raw-libraries.md) | 跨平台解碼候選、機型支援與授權 |
| [Rust 可行性](docs/research/rust-feasibility.md) | 以 Rust 整合解碼、顯示與模型推論的評估 |
| [SuperPicky 評估](docs/research/superpicky-evaluation.md) | 直接改或參考現有選鳥 App：連拍、鳥眼、評分、授權 |
| [可行性實驗](docs/research/feasibility-experiments.md) | 四項尚未開始的實驗計畫 |
| [實驗材料](docs/research/experiment-materials.md) | 公開樣本、資料集與環境需求 |
| [開放問題](docs/research/open-questions.md) | 還沒確認的問題與假設 |

進度在 [Birdy Project](https://github.com/users/derektu/projects/5) 看板追蹤。
