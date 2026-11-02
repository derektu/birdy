# Birdy 接手規則

## 開始工作

先讀 [README.md](README.md)，確認使用者這次授權的範圍。涉及技術研究時，讀 [technical-research.md](docs/technical-research.md) 與 [open-questions.md](docs/open-questions.md)。安排或執行實驗前，讀 [feasibility-experiments.md](docs/feasibility-experiments.md) 中的對應項目。

本專案沒有時間壓力。由使用者逐步安排研究，不自行設定日期、期限或開發時程。

## 目前工作邊界

初始化只包含 Markdown 文件與空白 GitHub Kanban Project。四項實驗維持 Planned／尚未開始。

在使用者另行授權前，不實作程式、不安裝 Dependencies、不下載 AI Models、不執行實驗、不建立正式 App 架構，也不設計完整 Culling Workflow。文件中的預計方法與成功條件是計畫，不是執行授權。

保留既有檔案與使用者內容。新增文件前先檢查同名檔案；已有內容時先閱讀，避免覆寫。修改或刪除既有檔案需符合當次使用者授權。本次初始化不進行 Git Commit；未來 commit、push 或其他發布操作也以使用者明確指示為準。

## 技術紀錄

- 依 README 的定義，區分 Documented、Hypothesis、To Verify。
- Documented 附官方文件或可靠來源，記錄查閱日期與版本限制。來源支持機型，不等於驗證了所有 RAW 變體。
- 實驗只有實際執行並留有證據後，才可記錄結果。提供樣本範圍、環境、工具版本、方法與限制。
- 區分鳥身定位、鳥頭定位、鳥眼定位、局部清晰度與模糊成因。AF Metadata、偵測信心分數與清晰度判斷不能互相替代。
- 維持「未能判斷」的可能性。缺少 AF 欄位、鳥眼太小或遮蔽，不可直接解讀為失焦。
- 候選工具不代表已選定。實驗結果不自動決定產品架構或完整流程。
- 相機研究包含 Canon EOS R5 Mark II、OM SYSTEM OM-1 第一代、Sony RX10 V（DSC-RX10M5）與 α7R VI（ILCE-7RM6）。按機型與 RAW 變體分開記錄；其他世代或同品牌的 AF 欄位不能直接當成指定機型的能力。
- 以繁體中文撰寫文件，保留工具名稱、欄位名稱與必要英文術語。

## 樣本與離線目標

照片依拍攝日期分目錄存放。未來樣本研究應維持原始 RAW（包含 CR3、ORF、ARW）與 Metadata 不變，輸出另存；不要因整理而搬移、改名或寫入原始照片。照片與 Metadata 上傳外部服務需另獲使用者授權。

優先評估本機離線方法。分開記錄工具與模型的取得需求，以及取得後的離線推論能力。模型、權重、執行框架與資料集的授權需分別確認。

## Issues 與 Kanban

Repo：[derektu/birdy](https://github.com/derektu/birdy)。Project：[Birdy](https://github.com/users/derektu/projects/5)。Repo 用於建立 issues 與追蹤進度。

目前看板刻意留空，不為 Planned 實驗自動建立 issue 或草稿卡片。未來使用者安排一項工作時，建立或重用對應 issue，加入 Birdy Project 並設為 Todo，讀回確認 Project 名稱與狀態。開始工作後設為 In Progress，符合該項驗收條件後才設為 Done；回報 issue 連結、實際狀態與未完成原因。
