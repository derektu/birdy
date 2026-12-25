# 跨平台開源 RAW 解碼函式庫

查閱日期：2026-11-16。這是文件研究，沒有安裝套件、下載照片或執行解碼實驗。四項可行性實驗仍為 Planned／尚未開始。證據標記沿用 [專案說明](../project.md#研究紀錄)。

## 研究結論

Documented：有不依賴 Apple ImageIO／Core Image 的開源 RAW 解碼選項。LibRaw 提供跨平台 C++ 函式庫與 C API；rawpy 是其 Python wrapper。Rust 方向可研究 DNGLab 專案的 Rawler。這些都可作為本機處理的候選，並不要求 Apple 原生 RAW 支援。[LibRaw 下載與平台](https://www.libraw.org/download)、[LibRaw 文件](https://www.libraw.org/docs)、[rawpy](https://github.com/letmaik/rawpy)、[Rawler](https://github.com/dnglab/dnglab/tree/main/rawler)。

建議：先把 LibRaw 列為跨平台解碼基準，rawpy 作為未來 Python 實驗的介面候選。Rawler 的 `main` 支援表已列出四台研究相機，值得並列查核，但需確認正式發行版本與穩定性。這是研究優先順序建議，尚未選定產品技術或架構。

## 「解開 RAW」需要分開確認

| 能力 | 意義與 Birdy 的待驗證項目 |
| --- | --- |
| 取得內嵌 Preview | Documented：LibRaw 可提取 JPEG 或其他縮圖資料。To Verify：各機型實際 Preview 尺寸、Orientation 與細節。 |
| 解壓 RAW 像素 | Documented：LibRaw `unpack()` 可取得原始影像資料。這不等於已產生一般可顯示的 RGB。 |
| 產生 RGB | Documented：LibRaw 有 `dcraw_process()` 與記憶體輸出 API。To Verify：demosaic、白平衡、色彩、降噪、銳化及尺度對鳥眼判讀的影響。 |
| 讀取 AF Metadata | To Verify：RAW 像素解碼成功不保證能取得所有 MakerNotes、AF 點或鳥眼座標，需按 Experiment 02 獨立研究。 |

API 來源：[LibRaw C++ API](https://www.libraw.org/docs/API-CXX.html)。Documented：LibRaw 官方將重點放在資料提取，內建基本轉換不是其宣稱的 production-quality rendering 範圍。因此要實測 Birdy 所需的分析輸入是否足夠，不能把「能解碼」等同完整 RAW 編輯器品質。[About LibRaw](https://www.libraw.org/about)。

## 候選比較

| 候選 | Documented | Birdy 的評估位置與限制 |
| --- | --- | --- |
| LibRaw | C++ 與 C API；原始碼支援 Windows、macOS、Linux 等平台；提供像素、處理必要 Metadata 與 Preview。 | 優先解碼基準。To Verify：每個 RAW 變體、工具版本、編譯功能與資源需求。 |
| rawpy | Python wrapper，提供 Linux、macOS、Windows 的 64-bit wheels；可存取 RAW、Preview 與 RGB 處理。 | 適合未來 Python 實驗。不是另一套獨立解碼器，機型支援取決於實際連結的 LibRaw。 |
| Rawler／DNGLab | Rust `rawler` crate 提供 RAW 像素與 Metadata；DNGLab 是使用該能力的 DNG 轉換工具。 | 可研究直接使用函式庫，並不要求 Birdy 先將照片轉成 DNG。官方提醒 Rawler API 尚未穩定，不遵循 SemVer。 |
| RawSpeed | C++ RAW 解碼函式庫，專注第一階段像素解碼，不是完整顯示處理。 | 暫不作為單一涵蓋所有機型的首選。darktable 現行程式仍明確將 CR3 交給 LibRaw，不能用 darktable 支援 CR3 推論 RawSpeed 單獨支援。 |

來源：[LibRaw 下載](https://www.libraw.org/download)、[LibRaw API](https://www.libraw.org/docs/API-overview.html)、[rawpy README](https://github.com/letmaik/rawpy/blob/main/README.md)、[DNGLab README](https://github.com/dnglab/dnglab#readme)、[RawSpeed README](https://github.com/darktable-org/rawspeed/blob/develop/README.rst)、[darktable CR3 路徑](https://github.com/darktable-org/darktable/blob/master/src/imageio/imageio_rawspeed.cc)。

To Verify：函式庫的跨平台宣告不等於 Birdy 已完成三個系統的打包與實測；Rawler 在各平台的實際組建、依賴及執行亦待驗證。

Documented：DNGLab README 註明 Windows 不屬官方支援平台，雖提供 Windows 預編譯檔，但該 build 未經測試。這是工具發布的限制，也提醒 Rawler 作為跨平台候選仍需實際驗證。[DNGLab 平台說明](https://github.com/dnglab/dnglab#installation)。

## 四台相機的文件支援狀態

| 相機與研究格式 | LibRaw 0.22 官方清單 | Rawler／DNGLab `main` 支援表 | 尚待實測 |
| --- | --- | --- | --- |
| Canon EOS R5 Mark II，C-RAW `.CR3` | Documented：列出 EOS R5 Mark II。清單本身未逐項保證所有拍攝變體。 | Documented：以 `Canon EOS R5m2` 列出，Modes 包含 `craw`、`raw`。 | 使用者實際 C-RAW、Preview、RGB 結果與資源需求。 |
| OM SYSTEM OM-1 第一代，`.ORF` | Documented：列出 OM-1，與 Mark II 分開。 | Documented：列出 `OM-1`，Modes 欄另標 `highres`。 | 一般 RAW 與特殊模式需分開核對，不據欄位文字推論所有模式已驗證。 |
| Sony RX10 V，DSC-RX10M5，`.ARW` | To Verify：本次清單只見 RX10 至 IV，未找到 V 的明確條目。 | Documented：列出 `DSC-RX10M5`，Modes 為 `all`。 | 正式版本是否包含、RAW 變體與真實解碼。 |
| Sony α7R VI，ILCE-7RM6，`.ARW` | To Verify：本次清單未找到 ILCE-7RM6 明確條目。 | Documented：列出 `ILCE-7RM6`，Modes 為 `all`。 | 正式版本是否包含、RAW 變體與真實解碼。 |

來源：[LibRaw 0.22 支援相機](https://www.libraw.org/supported-cameras)、[DNGLab main 支援相機](https://github.com/dnglab/dnglab/blob/main/SUPPORTED_CAMERAS.md)。前者註明以啟用完整功能的編譯為條件。後者是開發分支文件，不代表任意已發布 crate 或預編譯版本都有相同支援；`all` 是上游表格的標示，不是 Birdy 實測結論。

Documented：本次重新核對 Sony 官方來源，RX10 V 對應 DSC-RX10M5，規格列 ARW 5.0；ILCE-7RM6 對應 α7R VI，規格列 ARW 6.0。不能以 RX10 IV、RX100 V 或 α7R V 的支援替代。[RX10 V 規格](https://www.sony.jp/cyber-shot/products/DSC-RX10M5/spec.html)、[α7R VI 型號](https://helpguide.sony.net/ilc/2620/v1/en/index.html)、[ILCE-7RM6 規格](https://www.sony.com/electronics/support/e-mount-body-ilce-7-series/ilce-7rm6/specifications)。

To Verify：LibRaw 清單未列出 Sony 兩台，不等於已證明無法解碼；需再對照指定版本的程式碼、發行說明與實際樣本。也不能用某商業產品、付費支援方案或開發快照的支援，推論開源穩定版具有相同能力。

## 版本與授權

Documented：查閱時 LibRaw 下載頁的 release 標題仍寫 0.22.2，但下載連結與更新章節已列 0.22.3，存在頁內不一致。未來實驗應固定實際取得的 tag／版本及編譯功能，避免只記「最新版」。[LibRaw 下載頁](https://www.libraw.org/download)。

Documented：rawpy 穩定版使用穩定 LibRaw，預發版可使用較新快照；官方提供 `rawpy.libraw_version` 與 `rawpy.libraw_version_compiled` 查核實際版本。換用 wrapper 不會自動獲得尚未包含的機型支援。[rawpy 版本說明](https://github.com/letmaik/rawpy/blob/main/README.md#stable-vs-pre-release)。

| 候選 | 上游宣告授權 | 後續需確認 |
| --- | --- | --- |
| LibRaw | LGPL 2.1 或 CDDL 1.0，可選其一。 | 實際發行方式、修改及第三方可選功能的條件。 |
| rawpy | wrapper 為 MIT；底層 LibRaw 仍有獨立授權。 | 隨程式散布的所有元件，不能只看 wrapper 授權。 |
| Rawler | crate manifest 宣告 LGPL-2.1。 | 固定版本的 LICENSE、依賴與散布條件。 |
| RawSpeed | README 宣告 LGPL v2。 | 固定版本的完整條款及依賴。 |

來源：[LibRaw 授權](https://www.libraw.org/about#licensing)、[rawpy README 與授權檔](https://github.com/letmaik/rawpy)、[Rawler Cargo.toml](https://github.com/dnglab/dnglab/blob/main/rawler/Cargo.toml)、[RawSpeed README](https://github.com/darktable-org/rawspeed/blob/develop/README.rst)。這裡只記上游宣告，不據此替 Birdy 決定發布模式。

## 未來 Experiment 01 的查核重點

以下均為 To Verify，未開始執行，依使用者安排逐步進行。

- 固定候選函式庫、tag／commit、wrapper 版本、編譯功能、OS 與 CPU 架構。
- 每台相機分別驗證 Preview 提取、RAW 像素解碼、RGB 產生，保留失敗與不支援情況。
- 比較本機記憶體、讀檔及各處理階段耗時；目前沒有速度數字或勝出工具。
- 保留原始 RAW，固定降噪、銳化與縮放條件，避免它們改變鳥眼清晰度分析。
- AF Metadata 的可用性仍交由 Experiment 02 獨立確認。

Hypothesis：跨平台解碼可讓後續影像分析使用相同輸入處理邏輯，減少對 Apple 系統 RAW 更新的依賴。To Verify：不同平台與組建的輸出一致性，以及四台相機的實際支援，尚無實測證據。
