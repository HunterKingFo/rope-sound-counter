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
