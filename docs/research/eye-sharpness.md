# 鳥眼清晰度怎麼判斷

查閱日期：2026-12-25。本文是文件研究，沒有下載模型、沒有開啟使用者的照片，也沒有執行實驗。證據標記定義見 [專案說明](../project.md#研究紀錄)；沒有標記的「建議」是依這些證據做的判斷。

## 結論

- **連拍內排名可行性最高，先做這個。** 同一組連拍的鳥、光線、ISO 與大小相近，分數比較公平。
- **單張分五種結果：清楚、介於中間、模糊、沒有鳥眼、無法判斷。** 前三種的意思見[專案說明](../project.md#清晰程度的分類)。清晰度只看鳥，照片裡沒有鳥眼就建議淘汰。「模糊」的門檻要保守，沒有把握就歸「介於中間」。一個適用所有照片的分數門檻，目前沒有證據支持。
- **做法分兩段**：先找到眼睛，再用原始解析度量那一小塊。兩段分開驗收，才知道錯在哪裡。
- **清晰度先用傳統量測**，扣掉雜訊的影響。資料夠多、傳統方法確實不夠時，再訓練小模型。
- **找鳥眼的做法已有人用在產品上**：SuperPicky 先用 YOLO 找鳥，再用另一個模型找眼睛。技術上可行，剩下的缺口是授權，以及遠距離小鳥的準確度。第一個測試先用現成模型在自己電腦上找眼睛，找錯的另外記，不算成清晰度判錯。

## 找鳥

Documented：下列模型的程式與權重都是 Apache 2.0，可離線執行，COCO 的類別包含鳥。[授權與 AP 整理](https://roboflow.com/blog/best-commercially-usable-object-detection-models)、[RF-DETR 數據](https://rfdetr.roboflow.com/learn/benchmarks/)。

| 候選 | COCO AP50:95 | 限制 |
| --- | --- | --- |
| RF-DETR Nano 至 Large | 48.4 至 56.5 | 同系列的 XL、2XL 等尺寸使用另一種授權 |
| D-FINE | 42.8 至 55.8 | 查到的資料沒有列例外 |

這是 80 類物件的平均分數，不是鳥的準確度。YOLO11 等 Ultralytics 模型是 AGPL-3.0，會影響 Birdy 日後的散布方式。

**小鳥會在縮圖時消失。** 8192 px 寬的照片縮到 640 px，縮小 12.8 倍：原圖 300 px 的鳥剩約 23 px，100 px 的鳥剩約 8 px。處理方式有兩種：

- 把照片切成幾塊分別偵測。Documented：在空拍資料集上，小物件 AP50 提高約 4.5 至 4.7 個百分點，運算時間隨塊數增加。[SAHI 論文](https://arxiv.org/pdf/2202.06934)。To Verify：鳥照上的效果。
- Hypothesis：有 AF 位置時，先看 AF 附近那一塊，可能更快。

## 找鳥眼

| 候選 | 準確度 | 授權 | 對 Birdy 的意義 |
| --- | --- | --- | --- |
| [eye-pose-v0](https://huggingface.co/synthet/eye-pose-v0) | Documented：作者在 CUB 驗證集得到 pose mAP50-95 0.983；作者提醒遠距離野外照片可能不同 | 權重 AGPL-3.0；訓練照片限非商業研究與教育 | 適合在自己電腦上試，不適合直接當產品的定案 |
| [SuperAnimal-Bird](https://huggingface.co/DeepLabCut/DeepLabCutModelZoo-SuperAnimal-Bird/tree/main) | 頁面沒有列準確度與眼睛標註點 | 頁面沒有列。同系列的[四足動物模型](https://huggingface.co/mwmathis/DeepLabCutModelZoo-SuperAnimal-Quadruped)限非商業學術用途 | 授權問清楚之前不採用 |
| [SuperBirdEye](https://github.com/triple333sR9/SuperBirdEye)（SuperPicky 使用） | Documented：誤差容許圖片寬高的 5% 時，左右眼正確率都約 97.7%；測試照片與訓練照片同樣來自 CUB | repo 沒有授權檔；訓練照片限非商業研究與教育 | 證明小型專用模型可行，但權重不能直接拿來用 |
| 自己訓練 | 沒有數據 | 可以自己掌握，前提是照片與基礎模型的條款都允許 | 長期最乾淨，但需要多樣的標註照片 |

公開資料也有缺口：

- [CUB-200-2011](https://www.vision.caltech.edu/datasets/cub_200_2011) 有 11,788 張鳥照與 15 個部位標註，限非商業研究與教育用途。
- [AP-10K](https://github.com/superz678/ap-10k) 是 CC-BY-4.0，有左右眼標註，但說明沒有提到鳥類。

**論文的「找到眼睛」不等於夠準。** Documented：一項較早的 CUB 研究（arXiv 2015 年 11 月），容許誤差為鳥身長邊的 10% 時，左眼正確率 95.7%；縮到 5% 剩 66.3%，2% 只剩 11.3%。[論文](https://arxiv.org/pdf/1511.07063)。以 1000 px 的鳥計算，10% 是 100 px，可能比眼睛還大。這不代表現在模型的上限，但說明驗收要用「誤差是眼睛直徑的幾倍」，不能只看 mAP。

Documented：同作者的[鳥類偵測模型](https://huggingface.co/synthet/bird-detect-v0)也記錄，很小、剪影或被遮住的鳥仍然較弱。

## 量清晰度

| 方法 | 優點 | 弱點 |
| --- | --- | --- |
| 拉普拉斯類（看細節變化有多強） | 簡單、快，任何語言都能寫 | 容易把雜訊當成細節 |
| Tenengrad（看邊緣有多強） | 比拉普拉斯耐雜訊 | 仍受對比與羽毛紋理影響 |
| 邊緣寬度（眼睛邊緣或眼神光用幾個 px 過渡） | Hypothesis：最接近「有多糊」本身，較能跨照片比較 | 需要一段乾淨的邊緣；小眼睛與暗眼睛量不到 |
| 通用畫質模型（TOPIQ、MUSIQ 等） | 不必自己訓練 | 評的是整體觀感，不是鳥眼；常用工具 [pyiqa](https://pypi.org/project/pyiqa) 限非商業使用 |
| 自己訓練的鳥眼小模型 | 能學使用者的標準 | 需要大量標註，換相機可能失準 |

證據：

- Documented：顯微影像的比較中，Tenengrad 耐雜訊的表現明顯優於拉普拉斯類。[論文](https://pmc.ncbi.nlm.nih.gov/articles/PMC12115465/)。To Verify：鳥照是否相同。
- Documented：一個鳥眼評分專案的測試顯示，模糊的眼睛加上強雜訊後，拉普拉斯分數從 0.003 升到滿分 1.0；扣除估計的雜訊後，升幅不到原來的 5%。這是合成雜訊，真實照片只有 15 張裁切，沒有高 ISO。同一測試有 6 張撞到分數上限，無法互相比較。[測試紀錄](https://github.com/synthet/image-scoring-model/pull/9)。

建議第一輪比較三種：扣除雜訊的拉普拉斯、Tenengrad、邊緣寬度。

### 各種干擾

| 干擾 | 處理建議 |
| --- | --- |
| 高 ISO 雜訊 | 依 ISO 估計雜訊並扣除。估計前先避開 RAW 轉彩色時的插補，因為插補會讓雜訊互相牽連，扣除公式就不準。雜訊蓋過細節時回報無法判斷 |
| 羽毛紋理 | 只量眼睛與眼眶，不量整個頭。頭部分數另外記錄，當作輔助 |
| 小鳥 | 記錄眼睛直徑的 px 數。低於下限就是無法判斷；下限由測試決定 |
| 相機 JPEG 已銳化、降噪 | Preview 可以用來找鳥與找眼睛。清晰度用固定設定、關閉銳化與降噪的 RAW 裁切量。To Verify：兩者的排名若一致，就能只用 Preview，速度快很多 |
| 角度不同、眨眼 | 同一組連拍內也可能讓分數失準。閉眼與沒有鳥眼的照片不參加排名 |

### 跑焦還是動態模糊

Hypothesis：動態模糊有方向，跑焦則各方向相近；若鳥糊而前後的樹枝清楚，較像跑焦；整張朝同一方向糊，較像相機晃動。

Documented：2026 年一個動態模糊模型，在 CUHK 資料集圈出模糊範圍的 IoU 是 59.8%，作者也沒有報告跑焦的結果。[論文](https://arxiv.org/html/2602.18720)。眼睛只有幾十 px 時，線索更少。

建議第一版不判斷原因。對選片而言，眼睛糊了就是糊了；原因留到使用者覺得需要時再做。

## 「沒有鳥眼」和「無法判斷」

沒有鳥眼的照片對使用者沒有用，所以是淘汰的理由。但「照片裡真的沒有眼睛」和「程式沒找到眼睛」要分開，否則找眼模型一失手，好照片就會被標成淘汰。

| 結果 | 什麼時候用 | 處理 |
| --- | --- | --- |
| 沒有鳥眼 | 明確找到鳥頭，且眼睛背對鏡頭、被遮住或在畫面外 | 建議淘汰 |
| 無法判斷 | 找不到鳥或鳥頭、不確定眼睛在不在、眼睛太小、閉眼，或雜訊太強 | 放進「請確認」一組，寫出理由，由使用者看 |

判斷「沒有鳥眼」要有正面證據，不能只因為模型沒有輸出眼睛。Hypothesis：同一組連拍的前後幾張若在相近位置找到眼睛，這一張就更可能是漏找，應再找一次。

整組都無法判斷時，全部保留給使用者看，不硬選一張。Birdy 只標示，不刪除。

## 現有軟體怎麼做

| 軟體 | Documented 的做法 | 可以參考 |
| --- | --- | --- |
| [SuperPicky](#superpicky-的程式怎麼做) | 免費，支援 Mac 與 Windows，與 Birdy 最接近 | 見下一節 |
| [RawCull](https://rawcull.netlify.app/blog/2026/03/25/sharpness-scoring) | 以預設 512 px 的縮圖評分，ISO 越高先模糊越多，分數只在同一批內有意義 | ISO 補償與「不跨批比較」。縮圖太小，不足以看遠距離鳥眼 |
| [Lightroom Classic](https://helpx.adobe.com/lightroom-classic/help/assisted-culling.html) | 有眼睛對焦門檻，說明只提到人的眼睛 | 門檻由使用者拉動 |

RawCull 與 Lightroom 的頁面沒有提供「和人的判斷差多少」的數據。

## SuperPicky 的程式怎麼做

只讀程式與文件，沒有執行，也沒有使用它的模型。[superpickyapp/Superpicky](https://github.com/superpickyapp/Superpicky) 已停止維護，說明指向 [jamesphotography/SuperPicky](https://github.com/jamesphotography/SuperPicky)，後者到 2026-12-25 仍在更新。以下以後者的 `b5be080` 為準，都是 Documented。

**YOLO 找的是鳥，不是鳥眼。** 作者自己的[設計文件](https://github.com/jamesphotography/SuperPicky/blob/b5be08054877ddc0440ca18e423cefb8da484401/docs/EXIFTOOL_13.61_UPGRADE_AND_BIRD_EYE_AF_DESIGN.md)也更正了這個說法。

| 步驟 | 做法 |
| --- | --- |
| 讀圖 | 取出 RAW 內嵌的 JPEG，不解 RAW |
| 找鳥 | 現成的 `yolo11l-seg`，用 COCO 的鳥類類別。第一次以 640 px 找；沒找到再以 1024 px 重找，並用鳥種辨識把關 |
| 多隻鳥 | 選對焦點落在框內的那隻，否則選信心最高的 |
| 找眼睛 | 把鳥裁下來縮成 416 px，由 [ResNet50 模型](https://github.com/jamesphotography/SuperPicky/blob/b5be08054877ddc0440ca18e423cefb8da484401/core/keypoint_detector.py)輸出左眼、右眼、喙的位置，以及各自的可見度 |
| 量清晰度 | 以眼睛為圓心、眼喙距離的 1.2 倍為半徑，在裁切圖上算 Tenengrad。量的是整個頭，不只眼睛 |
| 高 ISO | ISO 800 以上每翻一倍扣 5% |
| 看不到眼睛 | 可見度低於 0.5 最多 2 星；眼與喙都低於 0.3 給 1 星。不會標成「沒有鳥眼」 |
| 對焦點 | 用 ExifTool 讀多家品牌。對焦點在鳥外、但頭部實測夠清楚時，以影像為準 |
| 連拍 | 間隔 250 ms 內、至少 4 張，再用影像雜湊比對 |

模型作者也試過 YOLOv8 找眼睛，最後列為最佳的是 [ResNet50](https://github.com/triple333sR9/SuperBirdEye/blob/cdf4cc3c69d8957c5ad420980577b89bfd29853d/README.md)。

### 從它的實測學到的事

- **沒找到眼睛不等於沒有眼睛。** 作者在一批 495 張照片中，發現 23% 的雙眼可見度低於 0.3，多數其實喙清楚、畫面銳利，早期版本因此把好照片打成零分。這支持把「沒有鳥眼」和「無法判斷」分開。
- **小鳥的分數會虛高。** 同一個頭縮小後，畫質沒變，Tenengrad 卻變高；從 512 px 縮到 64 px，高出 171.5 分（滿分 1000）。作者改用公式扣除。[實測紀錄](https://github.com/jamesphotography/SuperPicky/blob/b5be08054877ddc0440ca18e423cefb8da484401/docs/plans/2026-07-24-sharpness-size-compensation.md)。
- **人工驗收容易被騙。** 作者做了 88 組盲評，起初像是新方法大勝，拆開後發現只是人偏好較大的鳥，而且許多組來自同一次拍攝。[盲評紀錄](https://github.com/jamesphotography/SuperPicky/blob/b5be08054877ddc0440ca18e423cefb8da484401/docs/plans/2026-07-24-sharpness-normalization.md)。所以 Birdy 的測試要以不同連拍計數，並在同組內比較。
- **可見度不能當清晰度。** 它挑連拍最佳照片時，[排序程式](https://github.com/jamesphotography/SuperPicky/blob/b5be08054877ddc0440ca18e423cefb8da484401/core/burst_ranking.py)把 `left_eye`、`right_eye` 當成眼睛清晰度，但[寫入的值](https://github.com/jamesphotography/SuperPicky/blob/b5be08054877ddc0440ca18e423cefb8da484401/core/photo_processor.py)是可見度。Birdy 要把兩者存成不同欄位。

### 能不能拿來用

| 項目 | 授權 | 對 Birdy |
| --- | --- | --- |
| 程式 | `LICENSE` 檔是 AGPL-3.0，README 卻寫 GPL-3.0 | 抄進來再散布，Birdy 也得以相同授權開源 |
| YOLO11 | [AGPL-3.0，權重也算](https://www.ultralytics.com/license)；不開源要買商業授權 | 以 Apache 2.0 的 RF-DETR 或 D-FINE 代替 |
| 找眼模型 | 來源 repo 沒有授權檔；訓練用的 CUB 限非商業 | 沒有取得授權前不使用 |

建議只學做法，不拿程式與模型。這是依公開條款的判斷，不是法律意見。

### 對 Birdy 的影響

- 找眼模型照這個架構做：先裁出鳥，再用小模型同時輸出眼、喙的位置與可見度。喙的位置可用來判斷頭在不在，也能估計頭的大小。
- 清晰度分數要修正鳥的大小，第一輪測試把 SuperPicky 的扣分公式列為比較對象之一。
- 要散布 Birdy 時，找眼模型需要自己訓練，照片來源要允許這個用途。
- SuperPicky 的結果可以當對照組。是否在使用者的電腦上安裝它，由使用者決定。

## 程式語言

這個題目不會限制 Birdy 用什麼語言。

- **清晰度量測**是小範圍的像素計算，Python、Rust、C++、C#、TypeScript 都能做。
- **找鳥與找眼**可把模型轉成 ONNX，在 Mac 與 Windows 共用。Documented：ONNX Runtime 官方支援 Python、C／C++、C#、Java、JavaScript（含 Node.js）與 Objective-C；Rust 介面由社群維護。[官方文件](https://onnxruntime.ai/docs/get-started/)。
- **研究與訓練**建議用 Python，工具最齊，結果可以搬到任何產品語言。
- Apple Vision 只能在 Apple 平台使用，不適合當唯一方案。

## 在使用者電腦上的小測試

這是 [Experiment 04](feasibility-experiments.md#experiment-04--focus-assessment) 第一輪的範圍。使用者已同意，調整那一輪正在進行，還沒有結果。它回答一件事：**Birdy 標出來的結果，和使用者的判斷合不合？**

Birdy 先找眼睛、打分數、標出結果，使用者只檢查。方法由 Birdy 選擇，成敗只看標示對不對。

### 使用者要做什麼

共 **30 組連拍，每組 5 張**，分兩輪。畫面把同一組的五個鳥眼以 100% 大小排在一起，順序打散，不必自己找眼睛。五張可以一起縮放與移動，從整張看到眼睛細節。

「眼睛最清楚」與「整體最喜歡」分開選。後者看的是姿勢、背景與構圖，不算成清晰度判錯。

| 輪次 | 組數 | 使用者的動作 | 用途 |
| --- | --- | --- | --- |
| 調整 | 10 | 直接看 Birdy 的標示，只改錯的 | 找出常見錯誤，調整方法 |
| 驗收 | 20 組沒看過的 | 先點出眼睛最清楚、可以接受的照片（可多張），再顯示 Birdy 的標示，改掉錯的 | 計算正確率 |

每張可以標清楚、介於中間、模糊、看不出來、沒有眼睛或眼睛找錯。程式沒找到眼睛的照片，顯示整隻鳥；找不到鳥就顯示整張。幾天後再抽 5 組驗收過的重選一次，不顯示前次答案，看使用者自己是否一致。自己兩次都不一致的，不能要求程式答對。

以每組 30 秒推估，兩輪約 15 分鐘，重選約 3 分鐘；沒有實際量過。

30 組要涵蓋高 ISO、小鳥與鳥背對鏡頭的照片，每組都要有清楚與模糊的照片。候選由程式挑，另外隨機混入幾組，避免只挑到程式擅長的。現有照片來自兩天、一台相機，能不能湊滿要先看過才知道；湊不滿時照實記錄，不從同一組連拍多挑幾次來補。

### 避免被 Birdy 的答案影響

先看到答案的人容易跟著同意，所以：

- 正確率只算驗收那 20 組「先選再看」的答案。調整那 10 組只用來找錯，不拿來報成績。
- 五張全部顯示，不只顯示 Birdy 選的那張，才看得到漏掉的好照片。
- 選之前不顯示分數、標示與原本的拍攝順序。
- 驗收開始後不再調整方法。要調整，就換一批新的組別驗收。

單張的「清楚／模糊」是看過標示後才修改，仍會受影響，所以抓到的錯誤數只能當成下限。

### 怎麼評

以「隨機選一張」和「整張照片的清晰度」作對照。同一次拍攝的幾組連拍很相似，結果要另外按拍攝場景列出。下表的數字是建議值。

| 要證明的事 | 建議的通過條件 |
| --- | --- |
| 連拍內排名有用 | 20 組中至少 18 組，Birdy 的第一名在使用者選的照片內，且明顯勝過兩個對照 |
| 不誤丟能用的照片 | 使用者標「清楚」或「介於中間」、Birdy 卻標「模糊」的，單獨列出。這是最嚴重的錯誤，「清楚」標成「模糊」的目標是零張 |
| 單張標示可信 | 模糊標成清楚的另外列出。介於中間與無法判斷的比例也要列，避免靠大量棄權得到好成績 |
| 找得到眼睛 | 列出眼睛找錯與沒找到的比例，和清晰度判錯分開 |
| 不誤判沒有眼睛 | 有眼睛卻標成「沒有鳥眼」的，目標是零張，每一張都列出原因 |

下列項目由程式自己檢查，不需要使用者：

- 在裁切上加雜訊，排名是否反轉。
- Preview 與 RAW 的排名是否一致。
- 眼睛多小時開始出錯。眼睛大小由程式估計，只能當粗略參考。

這個規模只夠判斷「值不值得做」：20 組答對 18 組，真實正確率的 95% 信賴區間約 68% 至 99%。通過後再增加組數。

### 測完仍不知道的事

- 其他四台相機的表現，每台都要另外檢查。
- 不同鳥種、光線與背景。兩天的照片涵蓋不了。
- 可以隨產品散布的找眼模型。測試用的 eye-pose-v0 有授權限制，見[找鳥眼](#找鳥眼)。

## 沒讀到的資料

GitHub 頁面讀取受限，以下只看到標題，沒有當作證據：[鳥眼誤標研究](https://github.com/synthet/image-scoring-model/issues/48)、[雜訊問題原始討論](https://github.com/synthet/image-scoring-model/issues/8)、[另一個專案的可商用鳥眼模型整理](https://github.com/Kraziyi/Lumora/issues/118)與[鳥眼對焦指標](https://github.com/Kraziyi/Lumora/issues/119)。後兩項與 Birdy 的缺口直接相關，值得補讀。
