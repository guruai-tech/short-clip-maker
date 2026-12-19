// เรนเดอร์ภาพทั้งคลิปเป็นช่วงๆ (หยุดกลางทางแล้วรันใหม่จะทำต่อจากเดิม)
//   node render.mjs <clipId> <outDir> <concurrency>
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import path from 'path';
import fs from 'fs';
import os from 'os';

const [id, outDir, concurrency] = process.argv.slice(2);
const CHUNK = 600;
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const chromiumOptions = {gl: 'angle'};
const composition = await selectComposition({serveUrl, id, inputProps: {}, chromiumOptions});
const total = composition.durationInFrames;
const files = [];
const t0 = Date.now();
// Remotion ทิ้งสำเนาไฟล์ไว้ใน temp ทุกครั้ง: ลบเฉพาะที่เกิดหลังเริ่มรันนี้
const sweep = () => {
	for (const d of fs.readdirSync(os.tmpdir())) {
		if (!/^remotion-v4.*-assets/.test(d)) continue;
		const p = path.join(os.tmpdir(), d);
		try {
			if (fs.statSync(p).birthtimeMs >= t0) fs.rmSync(p, {recursive: true, force: true});
		} catch (e) {}
	}
};
for (let a = 0; a < total; a += CHUNK) {
	const b = Math.min(total - 1, a + CHUNK - 1);
	const out = path.resolve(outDir, `c_${String(a).padStart(5, '0')}.mp4`);
	files.push(out);
	if (fs.existsSync(out)) continue;
	const tmp = out.replace('.mp4', '.tmp.mp4');
	await renderMedia({composition, serveUrl, codec: 'h264', outputLocation: tmp, frameRange: [a, b], crf: 18, muted: true,
		imageFormat: 'jpeg', jpegQuality: 92, concurrency: Number(concurrency) || 2, chromiumOptions, inputProps: {}, logLevel: 'error'});
	fs.renameSync(tmp, out);
	console.log(`เรนเดอร์แล้ว ${Math.round(((b + 1) / total) * 100)}% (${Math.round((Date.now() - t0) / 1000)} วินาที)`);
	sweep();
}
fs.writeFileSync(path.join(outDir, 'list.txt'), files.map((f) => "file '" + f.split(path.sep).join('/') + "'").join('\n'));
try {
	fs.rmSync(serveUrl, {recursive: true, force: true});
} catch (e) {}
