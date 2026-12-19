// ถ่ายภาพนิ่งจากคลิปตามเวลา (วินาที) เพื่อตรวจหน้าตาก่อนเรนเดอร์จริง
//   node stills.mjs <clipId> <scale> <outDir> <t1> <t2> ...
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
import fs from 'fs';

const [id, scale, outDir, ...times] = process.argv.slice(2);
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const chromiumOptions = {gl: 'angle'};
const composition = await selectComposition({serveUrl, id, inputProps: {}, chromiumOptions});
for (const [i, a] of times.entries()) {
	await renderStill({
		composition,
		serveUrl,
		frame: Math.min(composition.durationInFrames - 1, Math.round(Number(a) * composition.fps)),
		output: path.resolve(outDir, `${String(i).padStart(3, '0')}.png`),
		scale: Number(scale),
		inputProps: {},
		chromiumOptions,
	});
}
try {
	fs.rmSync(serveUrl, {recursive: true, force: true});
} catch (e) {}
