# 尚未確認的問題與假設

Experiment 05 已有第一步結果，其他實驗都是 Planned／尚未開始。技術背景與來源見 [technical-research.md](technical-research.md)，預計方法與成功條件見 [feasibility-experiments.md](feasibility-experiments.md)。

## 讀取與影像輸入

既有 RAW-01 至 RAW-05 保留 Canon 研究背景；新增相機依下表分開追蹤，不以機型支援清單取代樣本測試。

| ID | 狀態 | 問題或假設 | 預計釐清方式 |
| --- | --- | --- | --- |
| CAM-01 | Documented + To Verify | OM-1 第一代與 Sony ILCE-7RM6 已列在 Apple macOS 26 RAW 清單；實際 Mac OS、RAW 變體與特殊模式是否適用？ | Experiment 01，記錄版本與各機型樣本。來源見技術研究。 |
| CAM-02 | To Verify | Sony RX10 V（DSC-RX10M5）的 Mac 原生 RAW 支援與最低適用版本為何？ | 查核指定 OS 的官方清單，再安排 Experiment 01；尚未確認不等於不支援。 |
| CAM-03 | To Verify | OM-1 ORF、RX10 V ARW、α7R VI ARW 各自能否提取 Preview 並完整解碼？ | Experiment 01，按機型、變體與工具列相容性表。 |
| CAM-04 | To Verify | 具體 LibRaw 版本對 RX10 V 與 α7R VI 的支援為何？ | 先核對版本與清單，再安排樣本驗證，不借用前代結論。 |

| ID | 狀態 | 問題或假設 | 預計釐清方式 |
| --- | --- | --- | --- |
| RAW-01 | To Verify | 使用者的 Mac、macOS 與工具版本是否能讀取實際 R5 Mark II C-RAW？ | Experiment 01，以真實樣本分工具測試。 |
| RAW-02 | To Verify | 檔案是否有可提取的 Embedded JPEG，其尺寸與方向為何？縮圖是否由 RAW 另行生成？ | Experiment 01，分辨輸出來源。 |
| RAW-03 | To Verify | 完整解碼的輸出尺寸、有效區域、色彩及處理設定為何？ | Experiment 01，核對輸出與設定。 |
| RAW-04 | Hypothesis + To Verify | Preview 可能足以找鳥，但未必足以判讀小鳥眼睛。 | Experiment 01、03、04，比較不同輸入的結果。 |
| RAW-05 | To Verify | 讀取、Preview 提取、完整解碼的耗時與記憶體需求是否適合本機？ | Experiment 01，先量測基準，不預設門檻。 |

## AF Metadata 與座標

下列 AF-01 至 AF-06 保留 Canon 研究問題；OM-1 與 Sony 另列，不沿用 Canon 座標系統。

| ID | 狀態 | 問題或假設 | 預計釐清方式 |
| --- | --- | --- | --- |
| OM-AF-01 | To Verify | OM-1 第一代 ORF 是否保存可用 AF 點或區域，ExifTool 能解析哪些欄位？ | Experiment 02，查核 Olympus／OM 相關群組及原始值。 |
| OM-AF-02 | To Verify | `AFPointSelected`、`AFTargetInfo`、`SubjectDetectInfo` 等候選若存在，其座標、時刻與主體語意為何？是否含鳥眼位置？ | Experiment 02，分 AF 模式與主體辨識設定，校驗實際疊圖。 |
| SONY-AF-01 | To Verify | RX10 V 的 ARW 是否保存可用 AF 位置？ | Experiment 02，獨立查核此機型與韌體，不以其他 RX10 世代推論。 |
| SONY-AF-02 | To Verify | α7R VI 的 ARW 是否保存可用 AF 位置？ | Experiment 02，獨立查核此機型與 RAW 變體，不以 α7R V 推論。 |
| SONY-AF-03 | To Verify | `FocusLocation`、`FocusFrameSize`、`FlexibleSpotPosition` 等候選在兩台 Sony 上是否存在及有效？能否識別鳥眼？ | Experiment 02，確認群組、模式條件、座標及快門時刻語意。 |
| AF-CROSS-01 | Hypothesis + To Verify | 若部分機型缺少可解析的 AF 記錄，純影像方法可能仍可評估清晰度。 | Experiment 04，比較有無 Metadata 的方法，缺欄位不直接判失焦。 |

| ID | 狀態 | 問題或假設 | 預計釐清方式 |
| --- | --- | --- | --- |
| AF-01 | To Verify | 實際 C-RAW 有哪些 AFInfo2 或其他 AF 群組與欄位？ | Experiment 02，保留原始值、群組及 ExifTool 版本。 |
| AF-02 | To Verify | 選取點、合焦點、主要點與區域陣列如何對應？ | Experiment 02，核對索引、有效數量與模式差異。 |
| AF-03 | Hypothesis + To Verify | 樣本可能使用中心原點、Y 朝上的 EOS 座標慣例。 | Experiment 02，用非中心點及橫直幅校驗，不直接套用。 |
| AF-04 | To Verify | AF 座標對應 RAW 有效區域、完整感光元件或 Preview 的哪個區域？ | Experiment 02，驗證裁切、縮放與 Orientation。 |
| AF-05 | To Verify | 鳥眼追蹤位置是否寫入檔案且能解析？ | Experiment 02，獨立確認其語意，不能以一般 AF 點代替。 |
| AF-06 | To Verify | AF 模式、追蹤設定與相機韌體是否影響可用欄位？ | Experiment 02，依可取得設定比較，記錄未涵蓋範圍。 |

## 偵測與本機運作

| ID | 狀態 | 問題或假設 | 預計釐清方式 |
| --- | --- | --- | --- |
| DET-01 | To Verify | 哪些具體模型與權重適合鳥照，能處理多鳥、小鳥、飛鳥與複雜背景？ | Experiment 03，使用人工標註與情境分類。 |
| DET-02 | To Verify | 影像縮放是否讓遠距離鳥消失，是否需要其他輸入處理？ | Experiment 03，比較尺寸及失敗案例。 |
| DET-03 | To Verify | 候選能否在實際 Mac 使用 MPS、Core ML 或 Vision，結果是否一致？ | Experiment 03，記錄裝置、轉換及 fallback。 |
| DET-04 | To Verify | 模型準備完成後能否完全離線推論？ | Experiment 03，獨立驗證離線執行。 |
| DET-05 | To Verify | 程式、權重與資料集的授權是否符合未來用途？ | 選定具體候選後查核各自條款，目前無結論。 |
| DET-06 | To Verify | 是否有適用的鳥頭或鳥眼模型，最小可辨識眼睛尺寸為何？ | Experiment 04，與人工局部區域對照。 |

## 鳥眼清晰度與模糊成因

| ID | 狀態 | 問題或假設 | 預計釐清方式 |
| --- | --- | --- | --- |
| FOC-01 | To Verify | 人工如何一致標註鳥眼清楚、模糊、不可見與無法判斷？ | Experiment 04，建立判讀準則並記錄分歧。 |
| FOC-02 | Hypothesis + To Verify | 局部鳥眼指標可能比整張照片或整隻鳥的分數更符合目標。 | Experiment 04，比較局部與全域評估錯誤。 |
| FOC-03 | Hypothesis + To Verify | 高 ISO 雜訊、羽毛與前景紋理可能讓候選指標產生誤判。 | Experiment 04，分情境評估 Laplacian Variance 與 Tenengrad。 |
| FOC-04 | To Verify | 能否區分跑焦、主體動態模糊、相機晃動與混合成因？ | Experiment 04，保留原因不確定案例。 |
| FOC-05 | To Verify | 鳥眼清楚但翅膀模糊時，量測能否保留鳥眼清晰的判斷？ | Experiment 04，分開標註眼睛、主體與翅膀。 |
| FOC-06 | Hypothesis + To Verify | AF Metadata 結合鳥類定位及局部分析可能改善結果。 | Experiment 04，比較單項與組合，確認實際增益。 |
| FOC-07 | To Verify | Preview 銳化、降噪與 RAW 處理是否改變清晰度排序？ | Experiment 04，控制處理設定後比較。 |
| FOC-08 | To Verify | 多鳥、遮蔽、閉眼或眼睛像素不足時，哪些區域可評估，何時保留未知？ | Experiment 04，分主體與可見性記錄，不自動當作失焦。 |
| FOC-09 | To Verify | 不同相機的解析度、雜訊與 RAW 處理會不會改變清晰度分數與適用門檻？ | Experiment 03、04，按機型報告，不從 Canon 直接外推。 |

## 連拍分組

背景見 [連拍分組](burst-grouping.md)，除另外註明外，由 Experiment 05 釐清。

| ID | 狀態 | 問題或假設 |
| --- | --- | --- |
| GRP-01 | To Verify | 依[已確認的定義](burst-grouping.md#幾乎同一張的定義)，使用者重複標註同一段時，切開的位置是否一致？ |
| GRP-02 | To Verify | R5 Mark II 的時間精度是 10 毫秒；其他機型有多精確？R5 Mark II 的連拍張號存在且和時間吻合，其他機型呢？預拍功能會不會影響？ |
| GRP-03 | To Verify | 0.5 秒在 R5 Mark II 每秒約 20 張時[切得乾淨](feasibility-experiments.md#第一步結果拍攝時間與連拍張號)；其他速度與相機是否也合用？ |
| GRP-04 | Hypothesis + To Verify | 裁出鳥再比較，能否分出轉頭與閉眼，同時不把模糊當成不同？ |
| GRP-05 | To Verify | 幾千張照片在使用者的 Mac 與 Windows 上要算多久？ |
| GRP-06 | To Verify | Sony 三台的 ARW 是否都有連拍張號，每次按快門是否從 1 重新開始？需要 Sony 樣本，Experiment 05 的 R5 Mark II 照片無法回答。 |

## 保留給後續研究的決策

目前未選定正式 App 架構、語言、UI 框架、讀取工具、偵測模型、清晰度演算法或產品門檻。完整 Culling Workflow 不在本次範圍。這些項目不是當前待辦，也沒有日期或期限；待使用者安排實驗並取得證據後，再決定是否討論。
