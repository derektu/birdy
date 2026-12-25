# 解開 RAW：做法、機型支援與授權

查閱日期：2026-12-25。這是文件與原始碼研究，加上 R5 Mark II 測試照片的 Metadata 讀取結果；還沒有完整解碼過任何一張照片。證據標記沿用 [專案說明](../project.md#研究紀錄)。

## 結論

建議分兩層取得影像，Mac 與 Windows 用同一套解碼器：

1. **瀏覽時先用相機存在 RAW 裡的 JPEG**（內嵌預覽），不必等解碼。
2. **預覽不夠大或不可用時，才完整解碼 RAW**，供放大檢查與清晰度分析。

解碼器建議以 **LibRaw** 為主，固定在 2026-11-04 之後的開發版本；用 **Rawler** 對照結果，並作為 RX10 V 的備案。這是建議，尚未選定。

- Documented：五台相機都有開源解碼路徑，但沒有一個函式庫的正式版能涵蓋全部機型與壓縮方式。
- Documented：LibRaw 正式版 0.22.3 只列出五台中的 R5 Mark II 與 OM-1。
- To Verify：每台相機的真實檔案能否在兩個系統正確解出來，見 [還要在電腦上證明的事](#還要在電腦上證明的事)。

## 機型支援

| 相機 | LibRaw 正式版 0.22.3（2026-10-24） | LibRaw 開發版（快照 2026-11-04 起） | Rawler `main`（2026-12-17） | macOS 內建 |
| --- | --- | --- | --- | --- |
| Canon EOS R5 Mark II | 列出 | 列出 | 有 RAW 與 C-RAW 樣本測試 | 26、27 列出 |
| OM SYSTEM OM-1 | 列出 | 列出 | 有一般與高解析模式樣本測試 | 26、27 列出 |
| Sony α1 II | 未列出 | 列出 | 有無損、有損、未壓縮樣本測試 | 26、27 列出 |
| Sony α7R VI | 未列出 | 列出，含新的有損壓縮 | 有無損與兩種有損樣本測試 | 26、27 列出 |
| Sony RX10 V | 未列出 | **未列出** | 有無損與有損樣本測試 | 只有 27 列出 |

以上都是 Documented，指上游的清單、程式碼或測試資料，不是 Birdy 的實測。來源：LibRaw [0.22.3 清單](https://github.com/LibRaw/LibRaw/blob/0.22.3/src/tables/cameralist.cpp)、[開發版清單](https://github.com/LibRaw/LibRaw/blob/master/src/tables/cameralist.cpp)、[更新紀錄](https://github.com/LibRaw/LibRaw/blob/master/Changelog.txt)；[Rawler 樣本測試](https://github.com/dnglab/dnglab/blob/main/rawler/tests/rawdb/mod.rs)；Apple [macOS 26 清單](https://support.apple.com/en-gu/122870)（2026-10-06）、[macOS 27 清單](https://support.apple.com/127493)（2026-12-04）。

Hypothesis：LibRaw 沒列出 RX10 V，仍可能解得開，因為 Sony 的解碼程式主要依壓縮方式選擇，但顏色與黑位可能不準。需用真實檔案確認。

### 壓縮方式

| 格式 | 狀態 |
| --- | --- |
| Canon C-RAW | Documented：LibRaw 與 Rawler 都有 CR3 解碼器，Rawler 有 R5 Mark II 的 C-RAW 樣本測試。 |
| Sony 無損壓縮 | Documented：Rawler 對三台 Sony 都有樣本測試。 |
| Sony α7R VI 的 Compressed 與 Compressed (HQ) | Documented：這是 ARW 6 的新壓縮法。LibRaw 0.22.3 沒有對應的解碼程式，開發版有。Rawler 在 2026-10-26 加入，正式版 0.8.0（2026-08-30）只有未完成的空殼。 |

α7R VI 的新壓縮法不能略過：Sony 的 30 張／秒連拍介紹就是以 Compressed (HQ) 說明連拍張數。來源：[Sony 規格](https://www.sony.co.uk/electronics/interchangeable-lens-cameras/ilce-7rm6/specifications)、[LibRaw 解碼器](https://github.com/LibRaw/LibRaw/blob/master/src/decoders/sony_arw6.cpp)、[Rawler 解碼器](https://github.com/dnglab/dnglab/tree/main/rawler/src/decompressors/arw6)、[Rawler 0.8.0](https://github.com/dnglab/dnglab/blob/v0.8.0/rawler/src/decompressors/arw6/mod.rs)。

## 內嵌預覽

| 相機 | 預覽大小 | 能否 100% 看鳥眼 |
| --- | --- | --- |
| R5 Mark II | 測試照片實測為原尺寸，見 [R5 Mark II 實測](#r5-mark-ii-實測)。 | 像素足夠。To Verify：細節是否足以判斷鳥眼。 |
| OM-1 | Documented：有開發者記錄 ORF 統一存 3200×2400，沒有點名 OM-1。To Verify：OM-1 的實際尺寸。 | Hypothesis：不夠。若確為此尺寸，長邊約為原圖六成，需要完整解碼。 |
| α1 II | Documented：前代 α1 有使用者回報含 1616×1080 與原尺寸兩張。To Verify：α1 II 是否相同。 | 有原尺寸圖才可以；1616×1080 不夠。 |
| α7R VI、RX10 V | To Verify：沒有找到可靠的尺寸紀錄。 | 未知。 |

來源：[CR3 格式研究](https://github.com/lclevy/canon_cr3)、[Rawler CR3 程式](https://github.com/dnglab/dnglab/blob/main/rawler/src/decoders/cr3.rs)、[ORF 預覽](https://github.com/rawtonic-app/rawtonic/pull/1109)、[α1 討論](https://www.lightroomqueen.com/community/threads/sony-a1-support.42388/)。

### R5 Mark II 實測

2026-12-25 在使用者的 Mac 上，以 ExifTool 13.55 唯讀讀取 [測試照片](../project.md#測試照片) 全部 619 張 CR3（相機韌體 1.3.2）。

| 照片尺寸 | 張數 | 原尺寸 JPEG 大小（最小／中位數／最大） | CR3 大小中位數 |
| --- | --- | --- | --- |
| 8192×5464 | 297 | 2.5／3.7／4.8 MB | 24.4 MB |
| 5088×3392 | 322 | 0.84／1.27／1.85 MB | 9.8 MB |

- 每張都有三個 JPEG：160×120 縮圖、1620×1080 預覽，以及與照片同尺寸的 `JpgFromRaw`。
- 讀完 619 張的 Metadata 約 26 秒，只跑一次，不含取出或顯示 JPEG。
- 限制：原尺寸數字來自 `Track1` 的 Metadata，只抽 10 張核對 JPEG 檔頭；縮圖與預覽的尺寸也只核對這 10 張。沒有檢視影像內容，也不能推論到其他韌體、拍攝設定或相機。

使用預覽時要注意：

- 預覽經過相機的銳化、降噪與 JPEG 壓縮。Hypothesis：它適合瀏覽與同組連拍初選；能否直接用來判斷鳥眼清晰度，要與完整解碼的結果比較。
- Documented：Canon 開啟 HDR PQ 時，預覽是 HEVC，不是 JPEG，需要另外的解碼器或改走完整解碼。[使用者回報](https://community.adobe.com/questions-563/cr3-raw-files-from-a-canon-eos-5r-mk-ii-will-not-display-in-macos-preview-if-hdr-pq-is-enabled-181891)。
- 同一個檔案可能有多張預覽。LibRaw 的 `thumbs_list` 會列出各張，程式要選最大的一張並記下尺寸，不能假設預設那張就是原尺寸。

## 完整解碼的速度

Documented：FlashRaw 作者在 M1 Ultra 上量到的 LibRaw 解壓時間如下。這是競爭專案公布的數字，機型也不是我們的五台，只能看量級；時間不含轉成彩色影像。[FlashRaw 測試](https://github.com/ybouane/flashraw/wiki)。

| 檔案 | LibRaw |
| --- | --- |
| Canon R5 CR3 | 138 ms |
| Sony α1 有損 | 132 ms |
| Sony α7R V 無損 | 761 ms |

Hypothesis：一般電腦會更慢，Sony 高畫素無損檔最吃力。若每張 0.76 秒、逐張處理，3,000 張約 38 分鐘，所以不適合在切換照片時才全部即時解碼。

FlashRaw 本身很快，採 MIT／Apache-2.0，但版本是 0.1.0，沒有列出 R5 Mark II、OM-1 第一代與三台目標 Sony，也不常態測試 Windows，暫不建議採用。

## 候選比較

| 候選 | Mac 與 Windows | 適合的語言 | 主要限制 |
| --- | --- | --- | --- |
| LibRaw | 都支援 | C、C++ 直接使用；Rust、Swift、C# 等可呼叫 C API；Python 用 rawpy | 新 Sony 需要開發版；RX10 V 未列出 |
| Rawler | Mac 可用；Windows 執行檔由上游標明未經測試 | Rust；其他語言要自己包一層 | API 不穩定；α7R VI 有損壓縮尚未進正式版 |
| macOS 內建（Core Image） | 只有 Mac | Swift、Objective-C | Windows 需另一套，兩邊的影像與清晰度分數可能不同 |
| Windows 內建（Raw Image Extension） | 只有 Windows | 可使用 WIC 的語言 | 沒有找到微軟公布的逐機型清單，無法確認五台支援 |
| RawSpeed | 可跨平台 | C++ | 不支援 R5 Mark II 的 CR3，也不支援 α7R VI 的新壓縮法 |

語言不會限制這項工作。Rust、C++、Python 都有現成的路；其他語言可以走 LibRaw 的 C API。

Documented：rawpy 正式版搭配 LibRaw 正式版，所以 `pip install rawpy` 拿到的版本不含三台新 Sony 的正式支援。實驗需用搭配新快照的預發版，或自行編譯。[rawpy 說明](https://github.com/letmaik/rawpy#stable-vs-pre-release)。

Documented：LibRaw 不以高品質成像為目標，內建的 RGB 轉換只供基本用途。Birdy 需要的是一致的分析影像，要實測是否足夠。[About LibRaw](https://www.libraw.org/about)。

其他來源：[DNGLab 平台說明](https://github.com/dnglab/dnglab#installation)、[RawSpeed 機型資料](https://github.com/darktable-org/rawspeed/blob/develop/data/cameras.xml)、[RawSpeed ARW 程式](https://github.com/darktable-org/rawspeed/blob/develop/src/librawspeed/decoders/ArwDecoder.cpp)。

## 授權

以下是上游宣告的授權，不是法律意見。

| 候選 | 授權 | 對 Birdy 的意義 |
| --- | --- | --- |
| LibRaw | LGPL 2.1 或 CDDL 1.0，擇一 | 閉源或收費 app 也有可行的使用方式，需附授權並公開對 LibRaw 本身的修改 |
| rawpy | MIT，底層 LibRaw 另計 | 要同時遵守兩者 |
| Rawler | LGPL 2.1 | Rust 預設把函式庫編進程式，閉源發布前要先確認如何符合 LGPL |

LibRaw 另有 GPL 的 demosaic 套件，不要加入，以免 Birdy 受 GPL 約束。來源：[LibRaw 授權](https://www.libraw.org/about#licensing)、[Rawler Cargo.toml](https://github.com/dnglab/dnglab/blob/main/rawler/Cargo.toml)、[rawpy](https://github.com/letmaik/rawpy)。

這些函式庫都在本機執行，解碼不需要網路。

## 還要在電腦上證明的事

以下全是 To Verify，做法接 [Experiment 01](feasibility-experiments.md#experiment-01--raw-reading含-cr3)，由使用者安排後才執行。R5 Mark II 可以先用現有照片，其他四台要先有樣本。

1. 其他四台相機的檔案裡有哪些內嵌預覽、尺寸多大；五台都要確認預覽的方向。
2. 用 LibRaw 開發版完整解碼，確認尺寸、方向與顏色正常；RX10 V 與 α7R VI 的三種壓縮方式都要試。
3. 同一張照片的鳥眼，並排比較內嵌預覽與完整解碼，確認清晰度排序是否一致。
4. 量測讀檔、取預覽、解碼、轉彩色各花多久，以及記憶體用量。
5. 在 Windows 重跑同一批檔案，確認解出的像素與 Mac 相同。
