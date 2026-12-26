# 讀取相機的對焦位置

查閱日期：2026-12-25。內容以文件與原始碼研究為主，另有一次[實際讀取 R5 Mark II 欄位的結果](#r5-mark-ii-實際讀到的欄位)；還沒有畫過框，也沒有比對影像。證據標記見 [專案說明](../project.md#研究紀錄)。「Documented」表示工具的原始碼或官方文件有寫，不表示已用 Birdy 的照片測過；實測結果會另外標明。

## 結論

五台相機都有可用的讀取路徑，但能讀到的細節差很多：

| 相機 | 對焦框 | 主體、頭、眼 | 把握程度 |
| --- | --- | --- | --- |
| Canon EOS R5 Mark II | 有，可多框，並標出合焦的框 | 有追蹤框，並標明追的是頭、身體、臉或眼 | 高：619 張實際照片都讀得到 |
| OM-1 第一代 | 有位置與大小 | 有主體框，另有一個頭或眼的細部框 | 高：現有外掛展示過 OM-1 拍鳥的結果 |
| Sony α1 II | 有一個位置，可能有框的大小 | 最多知道 AF 模式是動物眼或人眼追蹤，沒有獨立的鳥眼框 | 中高：現有外掛展示過此機型 |
| Sony α7R VI | 同上 | 同上 | 中：相機會顯示對焦框，欄位通用，未見此機型的疊圖實例 |
| Sony RX10 V | 同上 | 同上 | 中：同上 |

建議：

1. 用 **ExifTool** 讀取，隨 Birdy 一起安裝，當成獨立的背景程式呼叫。它是查過的工具中唯一涵蓋上表所有欄位的，而且任何程式語言都能呼叫。
2. Birdy 自己做一層很薄的換算，把各品牌的資料統一成「框、種類、來源、是否可信」。
3. 對焦框只用來決定先看照片的哪一塊。鳥眼是否清晰仍由影像判斷；沒有框時改找整張照片，不當成失焦。

## 每台相機能讀到什麼

以下欄位名稱都是 ExifTool 的名稱，出自 [Canon](https://github.com/exiftool/exiftool/blob/master/lib/Image/ExifTool/Canon.pm)、[Sony](https://github.com/exiftool/exiftool/blob/master/lib/Image/ExifTool/Sony.pm)、[Olympus／OM](https://github.com/exiftool/exiftool/blob/master/lib/Image/ExifTool/Olympus.pm) 的解析程式，查閱版本 13.71。

### Canon EOS R5 Mark II

| 欄位 | 意義 |
| --- | --- |
| `AFAreaXPositions`、`AFAreaYPositions`、`AFAreaWidths`、`AFAreaHeights` | 每個 AF 框的中心與大小 |
| `AFPointsInFocus`、`AFPointsSelected` | 哪些框合焦、哪些框被選取，內容是框的編號 |
| `AFImageWidth`、`AFImageHeight` | 上述座標所用的影像尺寸 |
| `AFTrackingArea` | 相機追蹤的那一塊：中心 X、中心 Y、寬、高 |
| `AFTrackingTarget` | 追蹤的是頭、身體、臉還是眼 |
| `AFDetectedParts`、`AFEyeUsed` | 偵測到哪些部位、用了哪隻眼 |
| `AFTrackingHistory` | 最近 12 筆追蹤紀錄，附時間 |

- Documented：後四列是這一代機型專用的解析，支援 R1 與 R5 Mark II。[更新紀錄](https://github.com/exiftool/exiftool/blob/master/Changes) 顯示相關 Canon 欄位在 2026 年 10 月底到 11 月的 13.60、13.61 版陸續加入。版本太舊會讀不到，因此要固定使用 13.68（最近的正式版）以上。
- Documented：韌體 1.0.0，以及部分 AF 框沒有移動的照片，紀錄格式不同，ExifTool 會略過追蹤欄位。
- Documented：每筆紀錄只存一個框。偵測到頭和眼時，只有正在追蹤的那個部位有位置。
- Documented：鳥常被標成貓、狗或馬。這個欄位不能用來判斷照片裡有沒有鳥。
- Hypothesis：`AFTrackingTarget` 是 Eye（眼）時，追蹤框就在鳥眼附近。它是快門前後的最近一筆取樣，高速移動的鳥可能已離開該位置。

#### R5 Mark II 實際讀到的欄位

2026-12-25 至 26 在使用者的 Mac 上，唯讀讀取 `data/` 的全部 619 張 `.CR3`，相機韌體 1.3.2。AF 框用 ExifTool 13.55 讀，追蹤欄位用 13.68 讀。只讀欄位，沒有看影像。

| 項目 | 結果 |
| --- | --- |
| 上表的 AF 框與合焦欄位 | 619 張全部都有 |
| 有效的 AF 框 | 618 張剛好一個，標為合焦，而且在畫面內；1 張有 1053 個 |
| `AFImageWidth`、`AFImageHeight` | 兩種照片尺寸都與照片本身相同 |
| 框寬，最小／中位數／最大 | 8192×5464：192／192／1116 像素；5088×3392：119／119／1196 像素 |
| X、Y 的正負 | 兩者都有正有負，符合以中心為原點 |

追蹤欄位：

| 項目 | 結果 |
| --- | --- |
| `AFTrackingTarget` | 眼 399、臉 150、身體 47、頭 12、無 11 |
| `AFDetectedParts` 含眼 | 416 張 |
| `AFDetectedSubject` | 狗或鳥 610、馬 5、貓 3、無 1 |
| `AFEyeUsed` | 未分辨左右 387、無資料 223、右眼 7、左眼 2 |
| `AFTrackingArea` | 619 張都有值，包括追蹤目標為「無」的 11 張 |
| 追蹤目標是眼時的框寬中位數 | 8192×5464：42 像素；5088×3392：22 像素 |

- `AFTrackingArea` 有值不代表真的追到東西，要一起看 `AFTrackingTarget`。
- 換算成同一種座標後，618 張只有一個 AF 框的照片，追蹤框的中心都在 AF 框內。換算方式見[座標怎麼換到照片上](#座標怎麼換到照片上)。
- 限制：619 張的 `AFAreaMode` 都是 13，不能代表其他對焦模式。
- 限制：欄位互相吻合，不代表位置正確。追蹤框是否真的落在鳥眼上，仍是 To Verify。

### OM SYSTEM OM-1 第一代

| 欄位 | 意義 |
| --- | --- |
| `AFFocusArea` | 對焦框：X、Y、寬、高 |
| `AFPointSelected` | 對焦框中心，以畫面比例表示 |
| `AFSelectedArea` | 主體偵測關閉時是使用者選的區域；開啟時是偵測過程的相關區域 |
| `SubjectDetectArea` | 主體框 |
| `SubjectDetectDetail` | 細部框，例如頭或眼 |
| `SubjectDetectStatus` | 說明細部是第一層（頭）還是第二層（眼） |

- Documented：Lightroom 外掛 Focus Points 的 [說明文件](https://github.com/FocusPointsLrC/Focus-Points/blob/master/docs/Focus-Points.md) 有 OM-1 拍鳥的疊圖，包括偵測到身體、頭、眼並對焦在眼上的例子。
- To Verify：外掛的例子沒有註明是 ORF 還是 JPEG，也沒有註明韌體。需用第一代的 ORF 確認。

### Sony α1 II、α7R VI、RX10 V

| 欄位 | 意義 |
| --- | --- |
| `FocusLocation` | 四個數字：影像寬、影像高、對焦位置 X、Y |
| `FocusFrameSize` | 以該位置為中心的框寬與框高；無資料時是 `n/a` |
| `AFAreaMode` | AF 模式，包括 Animal Eye Tracking |
| `FocalPlaneAFPointsUsed` 與各點位置 | 用到的相位對焦點，最多 15 個。這是 ExifTool 作者推測的意義 |

- Documented：Sony 說明書載明 [α1 II](https://helpguide.sony.net/ilc/2440/v1/en/contents/201h_focus_frame_display.html)、[α7R VI](https://helpguide.sony.net/ilc/2620/v1/en/contents/201h_focus_frame_display.html)、[RX10 V](https://helpguide.sony.net/dsc/2610/v1/en/contents/201h_focus_frame_display.html) 都能在回放時顯示對焦框。手動對焦的照片沒有框。
- Hypothesis：既然相機回放能顯示，檔案裡就有位置。ExifTool 讀 `FocusLocation` 時不限機型，所以三台應該都能讀。
- Documented：拿不到對焦位置時，Sony 會填入**影像正中央**。剛好落在正中央的值不可信，除非其他欄位能佐證。
- Documented：Sony 說明書提醒，綠框不保證主體合焦；對焦後改變構圖，框也會偏離主體。
- Documented：查到的欄位沒有鳥眼框。Focus Points 外掛也指出，α1 II 可能還有更多 AF 資料，但 ExifTool 沒有解出來。
- To Verify：α7R VI 與 RX10 V 是否寫入 `FocusFrameSize`、`AFAreaMode`；ExifTool 沒有逐台註明。

### 「有對焦框」不等於「合焦」

| 品牌 | 檔案能說的 | 不能說的 |
| --- | --- | --- |
| Canon | 哪些框被相機判定合焦 | 清單是空的不代表失焦。[Canon 社群的討論](https://community.usa.canon.com/t5/Camera-Software/Questions-on-focus-point-squares-in-DPP/td-p/497388) 提到，用背部按鍵對焦後放開再拍，可能沒有任何點 |
| OM | 對焦位置；`AFSearch` 可看出相機是否完成對焦 | 鳥眼是否清晰 |
| Sony | 對焦位置 | 查到的欄位中，沒有合焦成功與否的標記 |

## 座標怎麼換到照片上

各品牌的起點不同，要先換成同一種「左上角為原點、X 向右、Y 向下」的比例座標（0 到 1），再套到預覽圖或解開的 RAW。

| 資料 | 原點與單位 | 換算成比例 |
| --- | --- | --- |
| Canon AF 框 | 影像中心，Y 向上 | x = 0.5 + X ÷ `AFImageWidth`；y = 0.5 − Y ÷ `AFImageHeight` |
| Canon 追蹤框 | 全幅畫面的左上角，值是中心點，單位是全幅像素 | R5 Mark II 全幅照片：x = X ÷ 8192；y = Y ÷ 5464。5088×3392 照片：x = (X − 1552) ÷ 5088；y = (Y − 1036) ÷ 3392 |
| Sony `FocusLocation` | 左上角，值是中心點 | x = X ÷ 欄位裡的寬；y = Y ÷ 欄位裡的高 |
| OM 對焦框與主體框 | 左上角，值是框的左上角 | 加上半個框寬、框高，再除以 `AFFrameSize` 或 `SubjectDetectFrameSize` |

Canon AF 框、Sony 與 OM 的換算，都與 ExifTool 註解及 Focus Points 外掛的程式一致（Documented）。

Canon 兩列另有 619 張照片的欄位佐證，但不是看影像確認的：

- AF 框的 Y 向上：296 張只有一個框的全幅照片，用 Y 向上換算時全部與追蹤框重疊，用 Y 向下只有 44 張重疊。
- 追蹤框固定用全幅座標：322 張 5088×3392 照片，扣掉置中裁切的邊界 (1552, 1036) 後全部與 AF 框重疊，不扣則沒有一張重疊。

- **旋轉**：Hypothesis：座標以相機未轉正的橫向畫面為準，直幅照片先算位置，再和影像一起旋轉。外掛就是這樣處理。影像若已被解碼工具轉正，不能再轉第二次。
- **1.6 倍裁切**：R5 Mark II 的 5088×3392 照片，`AFImageWidth` 與 `AFImageHeight` 就是裁切後的尺寸（實測），所以 AF 框不必扣裁切邊界，追蹤框則要扣。Focus Points 外掛直接使用追蹤框的數值，沒有扣除邊界，參考它的程式時要留意。To Verify：畫框比對；其他相機的裁切模式。
- **其他長寬比**：16:9 或 1:1 等照片，RAW 可能保留完整的 3:2 畫面，座標卻只對應裁切後的範圍。外掛對 Sony 會補上兩者置中的差距。
- **RAW 邊緣**：解開的 RAW 常比相機 JPEG 多出一圈像素，要扣掉再套用比例。

## 用什麼工具讀

| 工具 | 五台相機的涵蓋 | 適合的語言 | 授權 | 判斷 |
| --- | --- | --- | --- | --- |
| [ExifTool](https://exiftool.org/) | 上述欄位全部有定義 | 任何能執行外部程式的語言；Python 有 PyExifTool，Node.js 有 exiftool-vendored | 與 Perl 相同，可選 Artistic 或 GPL | **建議** |
| [LibRaw](https://github.com/LibRaw/LibRaw) | Sony 位置可直接取得；Canon 只給 AF 框的原始資料；OM 只有對焦中心。沒有找到 R5 Mark II 追蹤框、Sony 框大小、OM 主體框 | C、C++，其他語言要經過包裝 | LGPL 2.1 或 CDDL 1.0 | 若解 RAW 也用它，可當備援 |
| [Exiv2](https://github.com/Exiv2/exiv2) | 能解 Canon AF 框、Sony 位置與框大小、OM 對焦中心；沒有找到 R5 Mark II 追蹤框與 OM 主體框 | C++；Python 有 pyexiv2 | GPL 2 以上 | 少了最有用的欄位，直接連結還會牽動 Birdy 的授權 |
| [exiftool-rs](https://crates.io/crates/exiftool-rs) | 1.2.0 自述內嵌 ExifTool 13.66 | Rust | GPL 3 以上 | 很新，由單一專案維護；先觀察 |
| 自己寫 | 只寫五台需要的欄位 | 任何語言 | 自訂 | 現成工具不夠用時才考慮；每次相機或韌體更新都要自己追 |

LibRaw 與 Exiv2 的內容是查 2026-12-25 的主分支原始碼，不代表正式版相同。LibRaw 主分支的相機清單有 α1 II、α7R VI、OM-1 與 R5 Mark II，沒有 RX10 V。

### 隨 Birdy 離線安裝

- **Windows**：官方提供內含 Perl 的執行檔，使用者不必另外安裝。Node.js 套件 `exiftool-vendored.exe` 解開後約 35 MB。
- **Mac**：官方版本需要 Perl。目前 macOS 內建 Perl，但 [Apple 已預告未來會移除](https://tidbits.com/2019/06/25/apple-to-deprecate-scripting-languages-in-future-versions-of-macos/)。小測試可用內建的；正式產品建議附上自己的 Perl。Apple 論壇有 [附上完整 Perl 並通過公證的例子](https://developer.apple.com/forums/thread/768535)，做法是把所有檔案放進 `Contents/MacOS`。
- **速度**：ExifTool 每次啟動都有成本。用 `-stay_open` 讓它持續待命，一次送整批照片。幾千張要多久還沒量。
- **唯讀**：Birdy 只送讀取指令，絕不送寫入指令。
- **授權**：ExifTool 當成獨立程式一起安裝，並附上它和 Perl 的授權文件。這是一般做法的推論，不是法律意見；公開發行前要再確認。

### 現有軟體怎麼做

| 軟體 | 做法 | 對 Birdy 的用處 |
| --- | --- | --- |
| Focus Points（Lightroom 外掛，Apache 2.0） | 附上 ExifTool，各品牌各有一段換算程式 | 可參考換算；授權允許重用，需保留聲明 |
| digiKam（GPL 2 以上） | 各品牌各有解析程式，R5 Mark II 有使用者回報 [可正常顯示](https://bugs.kde.org/show_bug.cgi?id=526889) | 適合用來對照，程式碼不要直接搬 |
| [Adobe Lightroom Classic](https://helpx.adobe.com/lightroom-classic/desktop/viewing-photos/view-focus-points-in-photos.html) | 顯示 Canon、Nikon、Sony 的對焦點；沒有 OM，頁面未列機型 | 可當對照答案 |
| 相機回放、Canon DPP | 原廠顯示 | 最可信的對照答案 |

## 要在使用者電腦上證明的事

等使用者談好測試方式才執行。只讀，不修改、不上傳照片。

### 第一步：欄位在不在（只讀拍攝資訊）

R5 Mark II [已有結果](#r5-mark-ii-實際讀到的欄位)。還沒量的是讀完整批要多久。

### 第二步：框畫得對不對

選約 20 張，涵蓋兩種尺寸、橫幅與直幅，而且對焦點明顯不在中央。畫出框後，和相機回放或 Canon DPP 比對。

追蹤目標是眼的照片，另外看追蹤框是否落在鳥眼上；這一項可以和清晰度測試一起做。

通過的條件：每一種尺寸與方向的框都落在相同位置。任何一種系統性偏移，就先修換算再往下做。

### 第三步：其他四台

每台先要約 5 張原始 RAW：橫幅、直幅、偏離中央、有鳥眼偵測，以及裁切模式。沒有照片前，維持 To Verify。

### 這個測試不能證明的事

框的位置正確，只代表 Birdy 重現了相機的紀錄。鳥眼清不清楚，要由清晰度測試回答。

## 查證限制

- ExifTool 論壇當天無法開啟，GitHub 上追蹤欄位的兩筆討論（#488、#507）也讀不到。追蹤欄位的說明只根據 ExifTool 原始碼的註解，沒有看到原始驗證樣本。
- 沒有找到 α7R VI、RX10 V 的公開疊圖實例。
