// MRI 每日限動動畫版：資料 → 動畫 HTML → 逐格錄影 → MP4 → 上傳到 Cloudflare Worker
// 由 GitHub Actions 執行（GAS 每天早上觸發），手動測試時不帶資料會用範例。
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { chromium } from 'playwright';
import { renderHtml, SAMPLE } from './template.js';

const FPS = 30, DUR = 7.0, N = Math.round(FPS * DUR);
const OUT = 'story.mp4', TMP = 'story.tmp.mp4';

function loadData() {
  for (const raw of [process.env.DATA, process.env.DATA_INPUT]) {
    if (!raw || raw === 'null' || !raw.trim()) continue;
    const d = JSON.parse(raw);
    if (d && d.postDate) return d;
  }
  console.log('沒有帶資料，使用範例（上傳日期 2000-01-01，不影響正式限動）');
  return { ...SAMPLE, postDate: '2000-01-01' };
}

const data = loadData();
if (!/^\d{4}-\d{2}-\d{2}$/.test(data.postDate)) throw new Error('postDate 格式錯誤');
writeFileSync('story.html', renderHtml(data, { anim: true }));

// 音效：依燈號選三種氛圍之一（偏低/一般＝平穩、升高＝張力、高度/極端＝強烈共振）
const MOOD = { low: 'calm', mid: 'calm', elevated: 'tension', high: 'intense', extreme: 'intense' }[data.level] || 'calm';
const audioArgs = process.env.NO_SOUND ? ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo'] : ['-i', `audio/${MOOD}.m4a`];
console.log('音效：', process.env.NO_SOUND ? '無聲' : MOOD);

// ffmpeg：影像從 stdin 讀 JPEG，音軌用上面選好的音效
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  ...audioArgs,
  '-map', '0:v', '-map', '1:a', '-shortest',
  '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '160k', '-af', 'afade=t=out:st=6.4:d=0.6', '-movflags', '+faststart', TMP], { stdio: ['pipe', 'inherit', 'inherit'] });
const ffDone = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exit ' + c))));

const t0 = Date.now();
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + process.cwd() + '/story.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => Promise.all([
    document.fonts.load('800 100px "JetBrains Mono"'),
    document.fonts.load('900 100px "Noto Sans TC"', '共振市場今日觀察'),
    document.fonts.load('700 100px "Noto Sans TC"', '美股台股歐股高收債公債黃金'),
  ]).then(() => document.fonts.ready));
  await page.waitForTimeout(500);
  for (let i = 0; i < N; i++) {
    await page.evaluate(t => window.setT(t), i / FPS);
    const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(jpg)) await new Promise(r => ff.stdin.once('drain', r));
  }
} finally {
  await browser.close();
  ff.stdin.end();
}
await ffDone;
renameSync(TMP, OUT);
const bytes = readFileSync(OUT);
console.log(`影片完成 ${data.postDate}：${(bytes.length / 1024).toFixed(0)} KB，耗時 ${((Date.now() - t0) / 1000).toFixed(1)} 秒`);

if (process.env.NO_UPLOAD) process.exit(0);
const res = await fetch(`${process.env.WORKER_URL}/video?date=${data.postDate}`, {
  method: 'PUT', headers: { 'X-Key': process.env.RENDER_KEY, 'content-type': 'video/mp4' }, body: bytes
});
const txt = await res.text();
if (!res.ok) throw new Error(`上傳失敗 ${res.status}：${txt}`);
console.log('已上傳：', txt);
