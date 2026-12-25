# Birdy 技術研究

資料查閱日期：2026-11-02。本文整理文件證據與研究方向，未執行樣本測試。證據標記定義見 [專案說明](../project.md#研究紀錄)。全部實驗仍為 Planned／尚未開始。

## 相機範圍與 RAW 支援

新增範圍以使用者指定的 OM-1 第一代、RX10v、A7R6 為準。以下將 Sony 名稱對應為 RX10 V（DSC-RX10M5）及 α7R VI（ILCE-7RM6），不以 RX10 IV 或 α7R V 替代。列入研究不代表已完成相容性驗證。

| 相機 | RAW 格式的文件證據 | Mac 原生 RAW 支援 | AF 位置記錄狀態 |
| --- | --- | --- | --- |
| Canon EOS R5 Mark II | 使用者指定 C-RAW `.CR3`，支援背景見下節。 | Documented：Apple 支援清單列出。To Verify：實際 C-RAW。 | To Verify：實際欄位、座標與鳥眼資訊。 |
| OM SYSTEM OM-1 第一代 | Documented：官方規格列出 12-bit 無損壓縮 RAW，官方 FAQ 列出 ORF。 | Documented：Apple macOS 26 清單列為 Olympus OM-1。To Verify：實際模式與樣本。 | Documented：ExifTool 有 OM 相關 AF 標籤。To Verify：此機型實際寫入與可解析內容。 |
| Sony RX10 V（DSC-RX10M5） | Documented：Sony 規格列出 ARW 5.0 RAW；Sony 說明 RAW 副檔名為 `.ARW`。 | To Verify：尚未確認指定 macOS 版本的官方支援。 | To Verify：此機型是否記錄 AF 位置及解析工具支援。 |
| Sony α7R VI（ILCE-7RM6） | Documented：Sony 規格列出 ARW 6.0 RAW。 | Documented：Apple macOS 26 清單列出 ILCE-7RM6。To Verify：各 RAW 變體與樣本。 | To Verify：此機型是否記錄 AF 位置及解析工具支援。 |

來源：[OM-1 第一代規格](https://jp.omsystem.com/product/dslr/om-omd/om/om1/spec.html)、[OM-1 ORF 官方 FAQ](https://digital-faq.jp.omsystem.com/faq/public/app/servlet/qadoc?QID=007075-1)、[Sony RX10 V 規格](https://www.sony.jp/cyber-shot/products/DSC-RX10M5/spec.html)、[Sony RAW 副檔名說明](https://www.sony.ie/electronics/support/compact-cameras-dsc-rx-series/dsc-rx10m5/articles/00024655)、[Sony ILCE-7RM6 規格](https://www.sony.com/electronics/support/e-mount-body-ilce-7-series/ilce-7rm6/specifications)、[α7R VI 型號對應](https://helpguide.sony.net/ilc/2620/v1/en/index.html)、[Apple macOS 26 RAW 清單](https://support.apple.com/en-gu/122870)。查閱日期：2026-11-02。

Documented：Apple 清單的可檢索內容與使用者回報均支持 OM-1、ILCE-7RM6 已列入。Apple 頁面本次直接擷取遇到限流，因此不對未讀到的個別註腳或所有特殊拍攝模式作保證。RX10 V 未取得足夠證據，保留 To Verify，不宣稱不支援。

Documented：本次查閱的 LibRaw 0.22 清單列出 OM-1；Sony 區段列出 RX10 至 IV，未找到 RX10 V 或 ILCE-7RM6 的明確條目。To Verify：這兩台 Sony 在具體 LibRaw 版本的支援，不把「未列出」當成無法解碼的實測結論。[LibRaw 相機清單](https://www.libraw.org/supported-cameras)。

To Verify：各機型的 Embedded Preview、完整解碼、裁切、Orientation、RAW 壓縮模式與特殊拍攝模式。相同副檔名不保證相同資料變體；各機型與工具版本分開驗證。

## CR3 與 C-RAW 讀取

Documented：Apple 的 macOS Sequoia RAW 支援清單列出 Canon EOS R5 Mark II；LibRaw 0.22 支援清單也列出此機型。這些清單支持機型層級的相容性，沒有證明 Birdy 的實際 C-RAW 樣本已能成功解碼。[Apple RAW 支援清單](https://support.apple.com/en-au/120534)、[LibRaw 支援相機](https://www.libraw.org/supported-cameras)。

Documented：ImageIO 提供影像來源與縮圖 API，Core Image 提供 `CIRAWFilter`。兩者是原生讀取研究入口，並非已選定的 Birdy 架構。[ImageIO 縮圖 API](https://developer.apple.com/documentation/imageio/cgimagesourcecreatethumbnailatindex(_:_:_:))、[CIRAWFilter](https://developer.apple.com/documentation/coreimage/cirawfilter)。

| 候選路徑 | 研究用途 | 證據狀態與限制 |
| --- | --- | --- |
| macOS ImageIO | 讀取影像、屬性與縮圖 | Documented：有相關 API。To Verify：指定 OS 與 C-RAW 樣本的實際輸出。 |
| Core Image | RAW 解碼與影像處理 | Documented：有 RAW filter。To Verify：輸出尺寸、處理設定與效能。 |
| LibRaw | 獨立 RAW 解碼候選 | Documented：支援清單列出機型。To Verify：實際版本、C-RAW 相容性與資源需求。 |
| CR3 Embedded JPEG Preview | 研究是否可快速取得可視影像 | To Verify：實際存在的預覽、提取方式、尺寸與方向。 |
| 完整 RAW 解碼 | 提供局部分析候選輸入 | To Verify：完整輸出是否成功、細節與記憶體成本。 |

Hypothesis：Embedded Preview 可能適合初步鳥類定位，完整解碼可能提供鳥眼分析所需的更多細節。兩者是否足夠、哪種更快，必須實測。

To Verify：成功產生縮圖是否使用內嵌 JPEG，或是工具另行解碼生成。不可把「取得縮圖」寫成「成功提取內嵌 Preview」，也不可把 Preview 顯示成功寫成 RAW 完整解碼成功。

To Verify：Orientation、有效影像區域、裁切、輸出尺寸、色彩與降噪銳化設定是否一致。未來效能紀錄需分開量測讀檔、提取、解碼、影像處理及資源使用；目前沒有速度或記憶體數值。

## Canon AF Metadata

各機型的欄位、座標換算與工具比較見 [讀取對焦位置](af-point-reading.md)。

Documented：ExifTool 的 Canon 標籤文件描述 MakerNotes 中的 AFInfo 與 AFInfo2。下列欄位是查找目標，並不保證全部屬於同一記錄或由 R5 Mark II 寫出。[Canon Tags](https://exiftool.org/TagNames/Canon.html)、[ExifTool 官方原始文件](https://raw.githubusercontent.com/exiftool/exiftool/master/html/TagNames/Canon.html)。

| 欄位 | 預計查核用途 |
| --- | --- |
| `AFPointsInFocus` | 查核相機記錄的合焦點及其表示方式。 |
| `AFPointsSelected` | 查核選取點，與合焦點分開解讀。 |
| `PrimaryAFPoint` | 查核主要點及其與其他點的索引關係。 |
| `AFAreaXPositions`、`AFAreaYPositions` | 查核區域位置與座標系統。 |
| `AFAreaWidths`、`AFAreaHeights` | 查核各區域尺寸及陣列對應。 |
| `AFImageWidth`、`AFImageHeight` | 查核 AF 座標所使用的影像尺寸。 |

Documented：ExifTool 在 AFInfo 說明中指出，座標以影像中心為原點，EOS 的 Y 正方向朝上；AFInfo2 說明也提醒座標存在混淆。此說明不是 R5 Mark II 所有 AF 記錄的轉換保證。

To Verify：實際檔案是否有上述欄位、屬於哪個群組、值如何編碼，以及不同 AF 模式與相機設定是否有差異。缺少欄位不等於拍攝時未合焦。

Hypothesis：若樣本確認使用中心原點、Y 朝上的座標，可研究先轉換到左上原點，再依有效區域、裁切、Orientation 與目標影像尺寸映射。To Verify：轉換順序、縮放、旋轉，以及是否有鏡射處理，均需用可辨認位置的樣本校驗，不能只憑疊圖看似合理。

To Verify：是否可取得鳥眼追蹤位置。目前未確認 R5 Mark II 的 C-RAW 寫出哪些 AF 資訊；相機有追蹤功能，不代表檔案保存可讀取的鳥眼座標。

## OM-1 第一代 AF Metadata

Documented：ExifTool 的 Olympus 標籤文件包含 OM 相機相關記錄。這是可研究的解析入口，不是 OM-1 樣本已驗證的證據。[Olympus Tags](https://exiftool.org/TagNames/Olympus.html)、[官方原始文件](https://raw.githubusercontent.com/exiftool/exiftool/master/html/TagNames/Olympus.html)。

| 候選欄位或群組 | 文件支持與待驗證項目 |
| --- | --- |
| `AFPointSelected`、`AFAreas` | Documented：有座標相關描述。To Verify：ORF 是否包含、數值單位與實際意義。 |
| `FocusInfo` 的 `AFPoint` | Documented：存在欄位，但部分說明針對較早機型。To Verify：是否適用 OM-1，不能視為通用座標。 |
| `AFTargetInfo` | Documented：描述 OM 相機選取區域與對焦區域的位置和大小，包含 `AFFrameSize`、`AFFocusArea`、`AFSelectedArea`。To Verify：OM-1 寫入情況與各模式語意。 |
| `SubjectDetectInfo` | Documented：存在主體偵測資訊群組。To Verify：能否辨認鳥類、頭部或眼睛位置。 |

To Verify：使用者目前不確定 OM-1 是否記錄對焦點。文件提供調查線索，但仍需區分相機回放能顯示 AF 區域、檔案有保存、工具能解析、以及能正確疊圖這四件事。一般區域資訊不等於鳥眼追蹤位置。座標轉換需獨立驗證，不套用 Canon 慣例。

## Sony RX10 V 與 α7R VI AF Metadata

Documented：ExifTool 的 Sony MakerNotes 文件列有下列候選。這是品牌層級標籤文件，不能據此宣稱 RX10 V 與 α7R VI 都會寫入。[Sony Tags](https://exiftool.org/TagNames/Sony.html)、[官方原始文件](https://raw.githubusercontent.com/exiftool/exiftool/master/html/TagNames/Sony.html)。

| 候選欄位 | 文件支持與待驗證項目 |
| --- | --- |
| `FocusLocation`、`FocusFrameSize` | Documented：有位置與框大小欄位。To Verify：兩台機型的存在性、單位、有效區域與拍攝時刻語意。 |
| `FlexibleSpotPosition` | Documented：座標有 Flexible Spot 模式條件。To Verify：指定機型與模式是否適用。 |
| `AFPointSelected` | Documented：部分記錄受機型、轉接環或 AF 模式限制。To Verify：不可直接解讀為這兩台的合焦點或眼睛座標。 |

To Verify：使用者目前不確定兩台是否記錄對焦點。需分別查核 ARW、相機韌體、RAW 變體與 AF 模式，保留工具版本及欄位群組。選取位置、追蹤框與快門時實際合焦位置不能混用。座標、裁切與 Orientation 需逐機型校驗，缺少欄位時也不能推論拍攝失焦。

Hypothesis：若 AF 記錄可讀，可能提供局部分析線索；若無法取得，仍可研究只依鳥類與鳥眼影像分析的可行性。To Verify：Metadata 的實際增益，以及是否能取得鳥眼位置。

## 本機鳥類偵測

目前沒有選定模型。偵測模型與執行框架是不同選擇，以下候選不是互斥的完整方案。

| 候選 | Documented | To Verify |
| --- | --- | --- |
| YOLO，包含 Ultralytics 實作作為研究例子 | 物件偵測可輸出 bounding box、類別與信心分數。[官方偵測文件](https://docs.ultralytics.com/tasks/detect/) | 特定模型與權重的 bird 類別、真實鳥照準確率、多鳥與小鳥能力。 |
| PyTorch + MPS | MPS backend 提供 Mac GPU 運算途徑。[PyTorch MPS](https://docs.pytorch.org/docs/stable/notes/mps.html) | 實際 Mac 是否可用、算子支援、CPU fallback、記憶體與效能。 |
| Core ML | Apple 提供裝置端模型整合框架。[Core ML](https://developer.apple.com/documentation/coreml) | 候選模型能否轉換、轉換後輸出一致性與實際運算裝置。 |
| Apple Vision | 提供影像分析與 Core ML 模型請求整合。[Vision](https://developer.apple.com/documentation/vision) | 所需模型與輸出是否適合 Birdy。框架存在不代表已有專用鳥眼模型。 |
| 其他鳥類專用模型 | 尚未選定，無已確認候選能力。 | 來源、權重、資料集、授權、離線能力與 Mac 支援。 |

To Verify：多隻鳥、小型或遠距離鳥類、飛行姿態、遮蔽與複雜背景。比較時需保留漏檢、誤檢及重複框，不只看成功示例。一般物件偵測基準不能替代使用者鳥照的結果。

To Verify：模型程式、權重與資料集的授權需分別記錄。Ultralytics 提供其授權說明，但不能將某一實作的條件泛化到所有 YOLO 模型；Birdy 尚無授權適用性結論。[Ultralytics 授權資訊](https://www.ultralytics.com/license)。

To Verify：工具與權重準備完成後，能否在離線環境完成推論；初次下載需求與日常離線運作需分開記錄。

## 鳥類合焦與清晰度評估

這是 Birdy 的核心研究問題。目標是鳥眼與主體的實際可見細節，尚未決定演算法、評分尺度或判定門檻。

以下全部是 Hypothesis，實際有效性與限制均為 To Verify，並非已證實適用於鳥照的結論。

| 方向 | 假設與需驗證的限制 |
| --- | --- |
| Bird Head / Eye Detection | 更精準的局部區域可能改善判定；小眼睛、遮蔽與側背面可能無法定位。 |
| AF Point 與 Bird Bounding Box 空間關係 | 可提供相機對焦區域的線索，仍不能直接證明鳥眼清晰。 |
| Bird Eye Region Sharpness | 局部量測可能更符合目標，但需確認眼睛像素量足夠。 |
| Laplacian Variance | 可作為候選局部清晰度指標；需檢查雜訊、紋理與處理設定的影響。 |
| Tenengrad | 可作為候選梯度指標；需檢查尺度、曝光與羽毛紋理是否干擾比較。 |
| Motion Blur Detection | 模糊方向與局部分布可能提供線索；跑焦與動態模糊可能同時存在。 |
| Subject vs Background Sharpness | 背景或前景比鳥眼清晰可能提供線索；不同區域紋理量未必可直接比較。 |
| Machine Learning-based Focus Assessment | 可能整合多種線索；需有鳥類適用的標註、獨立評估樣本與授權依據。 |

To Verify：未來需涵蓋鳥眼清晰但翅膀動態模糊、鳥身清晰但眼睛跑焦、前景樹枝清楚、高 ISO 雜訊干擾，以及羽毛清晰但眼睛模糊等案例。這些是待收集與標註的情境，尚無實際樣本結果。

Hypothesis：結合相機 Metadata、鳥類定位及局部影像分析，可能比單一線索可靠。To Verify：必須比較各線索單獨與組合的錯誤，確認是否真正改善，而非增加複雜度。

To Verify：Preview 與完整 RAW 的處理差異會不會改變清晰度排序，以及何時應回報「無法判斷」。目前沒有足以支持全照片通用門檻的證據。
