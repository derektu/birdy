# 連拍分組：怎麼判斷幾乎是同一張

查閱日期：2026-12-25。本文是桌面研究；用測試照片驗證的結果記在 [Experiment 05](feasibility-experiments.md#第一步結果拍攝時間與連拍張號)。證據標記見 [專案說明](../project.md#研究紀錄)。小測試的做法見 [Experiment 05](feasibility-experiments.md#experiment-05--burst-grouping)。

## 建議

分兩層做，兩層回答不同的問題：

1. **連拍段**：用拍攝時間切，相機寫的連拍張號當輔助。不看畫面，所以背景與翅膀怎麼變都不會把同一段飛行切散。
2. **幾乎同一張**：只在同一段裡比較，而且比鳥，不比整張畫面。先把兩張的鳥裁出來對齊，再比姿勢與頭部。

拿不準時分開，不合併。多分一組只是多看一眼；合錯了，值得留的那張可能被蓋在別張底下。分組只影響顯示，每張照片都要能展開看到。

這是 Hypothesis。第一層的依據較強，第二層能不能分出頭部的小轉動還沒有證據。

## 「幾乎同一張」的定義

使用者於 2026-12-25 確認採用。

> 同一段連拍裡，同一隻鳥、姿勢相同、頭的方向與眼睛狀態相同。除了清晰度以外，留哪一張都一樣。

| 兩張之間的差別 | 算幾乎同一張嗎 |
| --- | --- |
| 鳥在畫面裡的位置稍微移動、相機輕微晃動 | 算 |
| 追焦時背景不同，鳥的姿勢相同 | 算 |
| 一張清楚、一張模糊 | 算。這正是要從中挑一張的情況 |
| 翅膀位置明顯不同，例如上揚與下壓 | 不算，但仍在同一段 |
| 轉頭、閉眼或瞬膜蓋住眼睛、張嘴、叼到東西 | 不算，但仍在同一段 |
| 多了或少了一隻鳥、鳥被樹枝擋住 | 不算，但仍在同一段 |
| 停了一陣子後擺出同樣的姿勢 | 不算。只合併前後相連的照片 |

## 第一層：用時間與相機紀錄切連拍段

下表的欄位來自 ExifTool 13.68 的原始碼（[下載](https://www.cpan.org/authors/id/E/EX/EXIFTOOL/Image-ExifTool-13.68.tar.gz)，`lib/Image/ExifTool/` 下的 `Canon.pm`、`Sony.pm`、`Olympus.pm`）。Documented 只表示工具認得這個欄位。只有 R5 Mark II 用實際檔案確認過，其他相機都是 To Verify。

| 相機 | 可用的連拍紀錄 | 注意 |
| --- | --- | --- |
| R5 Mark II | `BurstShotNumber`：單張與每段第一張是 1，之後逐張加 1 | 常見的 `SequenceNumber` 在這台永遠是 0，不能用 |
| OM-1 | `DriveMode` 含張號，也能標示 ProCapture；`SpecialMode` 含序號 | 文件沒有針對 OM-1 第一代確認 |
| RX10 V | `SequenceImageNumber`、`SequenceFileNumber`、`SequenceLength` | 這台列在該表的適用機型中 |
| α7R VI、α1 II | 同上 | 原始碼註明 `SequenceFileNumber` 在這兩台「有時數值不對」；`SequenceImageNumber` 沒有這個註記，優先採用 |

有使用者在論壇說 R5 Mark II 的檔案裡有連拍的唯一編號，但沒有指出欄位名稱（[討論串](https://www.fredmiranda.com/forum/topic/1946585/)）。這是個人說法，尚未確認。

以時間為主的理由：

- 五台都有拍攝時間，張號則各家不同。
- 放開快門馬上再按，張號會重來，攝影者卻多半覺得是同一段。
- 使用者可能已經在相機上刪掉幾張，張號會缺。

要處理的狀況：

- **時間不夠細。** R5 Mark II 電子快門最高約每秒 30 張（[Canon](https://www.canon-europe.com/cameras/eos-r5-mark-ii/specifications/)），相隔約 33 毫秒；OM-1 鎖定對焦與曝光時最高每秒 120 張（[DPReview](https://www.dpreview.com/?p=293259)），相隔約 8 毫秒。只有整秒時排不出順序，要讀 `SubSecTimeOriginal`；時間相同時再看張號與檔名。
- **間隔多久算斷開。** 使用者平常用每秒 15、20 或 30 張，正常間隔約 67、50、33 毫秒。建議從 **0.5 秒**開始試：相鄰兩張相差不到 0.5 秒算同一段，等於容許中間少掉約 7 到 14 張，可吸收緩衝區滿時變慢或已刪掉幾張的情況。放開後 0.5 秒內再按，也會算同一段。R5 Mark II 每秒約 20 張的測試照片支持這個起點，其他速度與相機待驗證。
- **只有整秒時。** 0.5 秒的規則不能用，暫以相差不超過 1 秒算同一段，再用張號重新從 1 開始的位置輔助切開。
- **停很久的鳥。** 一段可能有幾百張，這時靠第二層再細分。

### Sony 相機裡的連拍群組

α1 II、α7R VI 與 RX10 V 都有「Display as Group」，回放時把一次連拍收成一組（[α1 II](https://helpguide.sony.net/ilc/2440/v1/en/contents/0506M_grouping_display.html)、[α7R VI](https://helpguide.sony.net/ilc/2620/v1/en/contents/0506M_grouping_display.html)、[RX10 V](https://helpguide.sony.net/dsc/2610/v1/en/contents/0506M_grouping_display.html)）。

| 問題 | 目前的答案 | 證據 |
| --- | --- | --- |
| 回放的群組記在哪裡？ | 看來靠記憶卡上的影像資料庫。說明書指出，照片在電腦處理過，或記憶卡在其他裝置用過，可能「無法顯示為一組」，並要使用者修復資料庫。[α1 II 說明](https://helpguide.sony.net/ilc/2440/v1/en/contents/0601_recover_image_db.html) | Documented：上述現象。Hypothesis：群組關係存在資料庫，說明書沒有明說 |
| RAW 裡有群組編號嗎？ | ExifTool 13.68 認得的一般連拍欄位只有張號與連拍模式，沒有群組編號。有編號的是另一種功能 Pixel Shift | Documented：工具認得的範圍。不能證明檔案裡一定沒有 |
| 複製到電腦後還在嗎？ | 只複製照片時，資料庫不會跟著來。張號寫在照片檔裡，原樣複製不會消失 | Hypothesis：依檔案結構推論 |
| 能還原成同一組嗎？ | 可以從時間加張號推回：張號從 1 重新開始，就是新的一次連拍 | To Verify：三台的實際 ARW |

因此 Birdy 不依賴 Sony 的群組，而是用時間切，再拿張號核對。

## 第二層：在同一段裡比較畫面

| 做法 | 停著不動的鳥 | 飛鳥、追焦 | 判斷 |
| --- | --- | --- | --- |
| 整張畫面的感知雜湊（把縮圖濃縮成短碼再比） | 能認出很像，但鳥小時幾乎只看背景，轉頭看不出來 | 背景一變就當成不同 | 當比較基準，也可用來找完全沒變的照片 |
| 整張畫面的特徵點比對（找相同的角點與紋理） | 適合對齊兩張 | 容易抓到背景；照片模糊時點會變少 | 用來對齊，不用來決定是否相同 |
| 整張畫面的影像 embedding（用模型轉成一串數字再比） | 「同一種鳥、同一根樹枝」就會很接近，小差異可能被忽略 | 比雜湊耐得住背景變化 | 不單獨使用 |
| 裁出鳥，對齊後直接比差異 | 最有機會看出轉頭、閉眼 | 翅膀位置不同會明顯反映 | **優先測試** |
| 裁出鳥再算 embedding | 同上，但小差異仍可能漏掉 | 能容忍大小與角度略變 | 第二優先，和前一項比較 |

表中的判斷都是依原理推論的 Hypothesis，沒有鳥類連拍的公開測試可以直接引用。

已有的相關依據：

- Documented：Princeton 的連拍選片研究先依時間排序，再用特徵點比相鄰照片，照片模糊時換成比較顏色分布。這支持「先時間、後相鄰比較」，也說明特徵點怕模糊。題材是一般照片，不是鳥。[論文](https://pixl.cs.princeton.edu/pubs/Chang_2016_ATF/chang2016-triage-preprint.pdf)
- Documented：Lightroom Classic 把「依時間」與「依畫面相似」做成兩種堆疊方式，各有一條滑桿。[Adobe](https://helpx.adobe.com/lightroom-classic/desktop/organize-photos-in-lightroom-classic/auto-stack.html)
- Documented：SnapGrade 以 3 秒內加上感知雜湊差異小於 10 位元當作同一段，兩個數字都能調。[說明](https://bibyutatsu.github.io/Blogs/2026/05/SnapGradePhotographer/)

### 三個要避開的陷阱

- **一路串下去。** 第 1 張像第 2 張，第 2 張像第 3 張，到第 40 張頭已經轉了半圈。每張都要和該組的代表照片比，不能只和前一張比。
- **模糊被當成不同。** 比較前先把兩張縮到相同的小尺寸，減少清晰度的影響，否則清楚與模糊的兩張會被拆開，後面就沒得挑。
- **頭太小。** 整隻鳥的分數會被身體蓋過，所以頭部要另外比。鳥頭像素不夠時標示「無法判斷」，不合併。

### 鳥的位置從哪來

需要鳥的框，最好也有頭的位置。來源是鳥類偵測（Experiment 03）或對焦點（Experiment 02）。兩者都沒有時，只做第一層，不用整張畫面硬猜。

## 速度

只和同組代表比，3,000 張大約比 3,000 次；全部兩兩相比要約 450 萬次。比較本身不是負擔，時間會花在讀出內嵌預覽、找鳥與跑模型。

唯一查到的模型參考數字：DINOv2 小型模型在 M4 Max 的瀏覽器裡每張約 30 毫秒（[模型頁](https://huggingface.co/litert-community/DINOv2-ViT-S14-LiteRT)），換算 3,000 張約 90 秒，不含讀檔與找鳥。使用者的電腦與 Windows 都要另外量。

第一層只讀 Metadata，可以先顯示連拍段；第二層在背景算完再補上，不必讓使用者等。

## 程式語言

沒有一種做法會限定語言。

| 工作 | 適合的語言 |
| --- | --- |
| 讀連拍欄位 | 任何語言都能呼叫 ExifTool。其他 Metadata 函式庫是否認得 `BurstShotNumber` 尚未查核 |
| 感知雜湊、相減比較 | 任何語言，計算很簡單 |
| 特徵點與對齊 | C++、Python 最直接，可用 OpenCV；Rust 有社群維護的 [opencv 套件](https://docs.rs/crate/opencv/0.98.2) |
| 模型推論 | ONNX Runtime 有 Python、C++、C#、Java、JavaScript、Objective-C 與 Rust 等[入門文件](https://onnxruntime.ai/docs/get-started/) |
| Apple 內建的相似度功能 | Swift、Objective-C。只有 Apple 平台能用，Windows 要另找做法，因此不建議 |

小測試建議用 Python，改做法最快。這不影響正式 App 選什麼語言。

模型授權：上述 DINOv2 模型頁標示 Apache-2.0。實際採用的權重仍要另外確認。

## 交給「挑最好的一張」的資料

- 每張屬於哪一段、哪一組，以及拍攝順序。
- 鳥與頭的框，以及和代表照片對齊的位移，讓清晰度比較同一個部位。
- 影像尺寸與裁切模式。尺寸不同的照片不能直接比清晰度分數。
- 為什麼切開：時間斷點、姿勢不同，或無法判斷。

代表照片在這裡只供比較，不代表最好。
