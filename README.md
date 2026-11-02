# Birdy

Birdy 是針對鳥類攝影的 Photo Culling 軟體研究專案，目標是盡可能在 Mac 本機離線運作。最重要的技術目標是評估鳥類主體，尤其鳥眼，是否真的清晰合焦。

## 專案背景與目標

以下是使用者提供的專案條件與方向，不是實驗結果。

| 項目 | 內容 |
| --- | --- |
| 工作目錄 | `~/projects/personal/birdy/` |
| 平台 | macOS，實際機型、晶片與系統版本待實驗時記錄 |
| 相機 | Canon EOS R5 Mark II、OM SYSTEM OM-1 第一代、Sony RX10 V、Sony α7R VI |
| 影像 | Canon C-RAW `.CR3`、OM-1 RAW `.ORF`、Sony RAW `.ARW`，具體變體待樣本確認 |
| 照片整理 | 依拍攝日期存放於不同目錄，保留既有組織方式 |
| 核心問題 | 鳥眼與主體的實際清晰度，包括跑焦與動態模糊 |
| 運作方向 | 優先本機離線，實際可行性待驗證 |

AF Point 落在鳥身上，不足以作為鳥眼清晰的判定依據。這是研究要處理的問題，尚無選定的判定演算法。

研究範圍包含 OM-1 第一代，不以 Mark II 的資料替代。使用者所稱 RX10v 與 A7R6 分別記為 Sony RX10 V（DSC-RX10M5）與 α7R VI（ILCE-7RM6）。RAW 格式與型號來源見技術研究文件。列入研究不表示已承諾產品支援。

## 目前狀態

本次初始化日期為 2026-11-02，只建立文件與空白進度看板。四項實驗全部是 **Planned／尚未開始**，沒有實測效能、模型比較或準確率結果。

正式軟體架構、程式語言、UI 框架、模型與完整 Culling Workflow 均未決定，也不在目前討論範圍。沒有開發時程或期限，後續由使用者有空時逐步安排。

## 文件入口與證據標記

- [AGENTS.md](AGENTS.md)：未來 Codex 接手規則與操作邊界。
- [技術研究](docs/technical-research.md)：技術理解、候選工具、限制與來源。
- [可行性實驗](docs/feasibility-experiments.md)：四項 Planned 實驗的目的、方法與成功條件。
- [開放問題](docs/open-questions.md)：未確認事項與待驗證假設。

技術資訊使用下列標記。標記可並列，表示文件描述與實際適用性不同。

| 標記 | 意義 |
| --- | --- |
| Documented | 有明確文件或可靠來源支持。需附來源與適用範圍，並不表示已在本專案測試。 |
| Hypothesis | 用來引導研究的推測，尚無足夠證據。 |
| To Verify | 需要使用實際樣本與環境驗證的問題。 |

官方支援清單列出 R5 Mark II 屬於 Documented；指定 Mac 能正確處理使用者的 C-RAW 屬於 To Verify。來源與限制見技術研究文件。

新增相機方面，Apple macOS 26 RAW 清單列出 OM-1 與 ILCE-7RM6，與使用者查閱結果一致，屬於 Documented；實際 RAW 變體與樣本解碼仍為 To Verify。RX10 V 的 Mac 原生 RAW 支援尚待確認。三台新增相機的 AF 位置記錄、可解析性與鳥眼追蹤座標均未經樣本驗證。

## 進度追蹤

[GitHub repo](https://github.com/derektu/birdy) 用來建立 issues、追蹤進度。[Birdy Kanban Project](https://github.com/users/derektu/projects/5) 已連結 repo，狀態為 Todo、In Progress、Done，初始化時保持空白，不建立 issues 或草稿卡片。

未來使用者安排研究工作時，再建立對應 issue 並加入 Project。文件中的 Planned 項目只是研究計畫，不代表已開始，也不自動產生 issue。

## 建議起點

可先安排 Experiment 01，依使用者選定的相機與 RAW 樣本，驗證讀取、Preview 與完整解碼能力，為後續分析建立可信的影像輸入。可先選一台，不要求四台同時開始。實驗順序可依結果調整；本文件不授權啟動實驗。
