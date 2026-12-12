# momo-story-video

MRI 每日限動的動畫版產生器。

- GAS 專案「MOMO每日限動」每天約 9:15 呼叫 GitHub API（repository_dispatch, type `render`），把當天的 MRI 資料傳進來。
- GitHub Actions 用 Playwright 逐格錄製 `template.js` 的動畫，ffmpeg 轉成 1080×1920、9 秒的 MP4（含無聲音軌）。
- 上傳到 Cloudflare Worker `story.momowinwin.com/story/日期.mp4`，GAS 約 9:50 發限動時會優先用影片，影片沒有就發靜態圖。

設定：Settings → Secrets and variables → Actions → 新增 `RENDER_KEY`（跟 Worker 同一把）。

手動測試：Actions → MRI 限動動畫 → Run workflow（留空用範例資料）。

## 音效
`audio/` 有三種自行合成的氛圍音效（`tools/make_audio.py` 產生），依燈號自動選：
- `calm.m4a`：共振偏低、一般波動
- `tension.m4a`：共振升高
- `intense.m4a`：高度共振、歷史極端（心跳加快、第 5 秒警鐘；畫面波紋同步加快、警鐘時閃紅）

想要無聲版：執行時加環境變數 `NO_SOUND=1`。
