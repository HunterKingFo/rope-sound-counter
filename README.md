# RopeLab 跳繩計數

[5.0 骨架版](https://hunterkingfo.github.io/rope-sound-counter/) · [4.2 輕量版](https://hunterkingfo.github.io/rope-sound-counter/RopeLab4.2.html)

RopeLab 5.0｜跳繩計數
將 index.html 和 pose/ 一起放進 GitHub Pages 的發布目錄，保留原始檔名和路徑。使用 HTTPS 站點。
Mac 本機可在解壓目錄執行 python3 -m http.server 8000 --bind 127.0.0.1，再開 http://localhost:8000/ 。直接點開 HTML 可能無法載入骨架。
即時影音請允許相機和麥克風，固定手機，畫面只留一位跳繩者。點頭頂後開始跳，連續三下後回溯第一下起算。
匯入影片請選影音交叉計數，點選頭頂後開始。要從首跳算滿一分鐘，請保留足夠片尾並選「到結尾」。
即時聽音和匯入單一聲音／影像沿用原演算法，不啟用骨架。影音模式使用動態聲音門檻，配對穩定後才調整時間差。
5.0 加入肩膀和髖部上下位移的峰值，協助判別聲音候選和節奏缺口。僅估算跳躍，不保證繩子過腳，不判定雙迴旋。絆繩請回看。
骨架模型在裝置執行，程式不會上傳影音。低速裝置若幀率太低，請在下一輪關閉骨架。模型無法載入時仍可用 4.2 影音功能。
模型與程式來源
Google MediaPipe Tasks Vision 0.10.22-rc.20250304
https://www.npmjs.com/package/@mediapipe/tasks-vision
https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
MediaPipe 原始授權見 pose/LICENSE。
匯入影音使用骨架時以 0.5 倍速分析，前段取樣不足時降到 0.32 倍速。即時分析若一輪累計八次骨架推論超過 55 毫秒，會自動暫停本輪骨架以減少掉幀。


---

## 即時聽音操作
手機用的靜態網頁：用麥克風估計繩子落地次數，支援 1／3／5 分鐘、第一下有效繩聲起表及靈敏度校正。聲音只在瀏覽器處理，不錄音、不上傳。

## 使用
1. 用手機 Chrome 打開 GitHub Pages，允許麥克風並把網頁留在前景。
2. 點「引導校正」，安靜 3 秒，再跳 10 下。套用後用「自由試跳」核對人工計數；自由試跳與正式計時使用相同的跳繩節奏判定。
3. 如果靈敏度已調到 0 仍多算，開啟「更低靈敏度」。選項預設關閉，開啟時最低靈敏度的音量門檻從 −14 提高到 −6 dBFS。建議從 0 開始自由試跳 20 下；如果漏算，再逐格調高靈敏度。設定保留在目前瀏覽器。
4. 選時長並按「準備」。連續三下確認節奏，計時回溯到第一下。計時中會用節奏減少同一跳的重複觸發；停一段時間後需要重新確認節奏，計時仍繼續。
5. 規律的噪音仍可能誤計，短暫停頓後零星的跳聲也可能漏計。純聲音不能確認繩子有沒有過腳，請當作練習輔助。

## 本機開發
無需建置。執行 `python3 -m http.server 8000`，在同一台電腦開啟 `http://localhost:8000`。手機測試請使用 HTTPS，區網 HTTP 通常無法使用麥克風。

## 靈感
參考 [Thumper](https://github.com/nadahalli/thumper) 用麥克風偵測繩擊的構想。本專案獨立實作，並非 fork，不含 Thumper 原始碼。

