import React from 'react';
import {icons} from 'lucide-react';
import {Img, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {C, F} from './theme';
import {SP, card, rich} from './frame';
import {clamp, lerp, popK, prog} from './ui';

/** ฉากสำเร็จรูป: ข้อมูลทั้งหมดมาจาก clips.json  เวลาแต่ละชิ้นคือ at = [ประโยคที่, สัดส่วน] */
type A = {at: number[]; to?: number[]};
type Ctx = SP & {accent: string; channel: {channel_name: string; tagline: string; icon?: string}};
const RED = '#E5383B';
const GREEN = '#1FA35B';

const Ic: React.FC<{n: string; s: number; c?: string; w?: number}> = ({n, s, c = C.ink, w = 2.4}) => {
	const I = (icons as any)[n];
	if (!I) throw new Error('unknown icon ' + n);
	return <I size={s} color={c} strokeWidth={w} style={{display: 'block', flexShrink: 0}} />;
};

/** โผล่ตามเวลา โดยจองพื้นที่ไว้ก่อน (ของไม่กระโดด) */
const R: React.FC<{p: Ctx; a?: A; style?: React.CSSProperties; from?: number; children?: React.ReactNode}> = ({p, a, style, from = 0.7, children}) => {
	const at = a ? p.at(a.at) : -1;
	const k = a ? popK(p.t, at) : 1;
	return (
		<div style={{...style, visibility: p.t < at ? 'hidden' : 'visible', opacity: a ? clamp((p.t - at) / 0.12) : 1, transform: `translateY(${(1 - k) * 28}px) scale(${from + (1 - from) * k}) ${style?.transform ?? ''}`}}>
			{children}
		</div>
	);
};

/** ข้อความที่พิมพ์ทีละตัว ตั้งแต่ at ถึง to */
const typed = (p: Ctx, text: string, a: A) => {
	if (!a.to) return text;
	const s = p.at(a.at);
	const chars = Array.from(new Intl.Segmenter('th', {granularity: 'grapheme'}).segment(text), (x) => x.segment);
	return chars.slice(0, Math.round(chars.length * clamp((p.t - s) / (p.at(a.to) - s)))).join('');
};

const Note: React.FC<{children?: React.ReactNode}> = ({children = 'ภาพประกอบ'}) => (
	<div style={{alignSelf: 'flex-end', marginRight: 60, fontFamily: F.thai, fontSize: 22, fontWeight: 600, color: '#fff', background: 'rgba(20,16,30,0.45)', padding: '2px 14px', borderRadius: 10}}>{children}</div>
);

const Stamp: React.FC<{p: Ctx; d?: A & {text: string; tone?: string}; style?: React.CSSProperties}> = ({p, d, style}) => {
	if (!d) return null;
	return (
		<R p={p} a={d} from={1.8} style={{alignSelf: 'center', fontSize: 52, fontWeight: 900, color: '#fff', background: d.tone === 'green' ? GREEN : RED, padding: '10px 40px 14px', borderRadius: 26, border: '6px solid #fff', boxShadow: '0 18px 40px rgba(40,10,30,0.35)', textAlign: 'center', maxWidth: 960, lineHeight: 1.35, ...style, transform: 'rotate(-3deg)'}}>
			{d.text}
		</R>
	);
};

const Bars: React.FC<{t: number; n: number; w: number; h: number; color: string; live?: number}> = ({t, n, w, h, color, live = 1}) => (
	<div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: w * 0.6, height: h}}>
		{Array.from({length: n}, (_, i) => {
			const v = 0.16 + live * 0.84 * Math.abs(Math.sin(t * 7.3 + i * 1.7) * Math.sin(t * 2.9 + i * 0.63));
			return <div key={i} style={{width: w, height: Math.max(w, h * v), borderRadius: w, background: color}} />;
		})}
	</div>
);

// ───────── call ─────────
const Call = ({p, d}: {p: Ctx; d: any}) => (
	<>
		<R p={p} style={{width: 760, borderRadius: 48, padding: '34px 30px 36px', background: 'linear-gradient(165deg, #2B2740, #15131F)', boxShadow: '0 0 0 6px rgba(255,255,255,0.75), 0 30px 70px rgba(30,10,60,0.4)', color: '#fff', textAlign: 'center'}}>
			<div style={{fontSize: 30, fontWeight: 700, opacity: 0.6}}>สายเรียกเข้า…</div>
			<div style={{margin: '16px auto 8px', width: 136, height: 136, borderRadius: 68, background: '#FFD23F', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 ${10 + 9 * Math.sin(p.T * 8)}px rgba(255,210,63,0.25)`}}>
				<Ic n="User" s={84} c="#2B2740" />
			</div>
			<div style={{fontSize: 56, fontWeight: 900, lineHeight: 1.45}}>{d.caller}</div>
			<div style={{fontSize: 30, fontWeight: 600, opacity: 0.6, marginBottom: 14}}>{d.sub}</div>
			<Bars t={p.T} n={21} w={12} h={70} color="#7FE3B0" />
		</R>
		{d.bubbles.map((b: any, i: number) => (
			<R key={i} p={p} a={b} style={{...card, fontSize: 44, fontWeight: 800, padding: '12px 34px 16px', marginTop: -6, maxWidth: 920, textAlign: 'center'}}>
				“{b.text}”
			</R>
		))}
		<Stamp p={p} d={d.stamp} style={{marginTop: -30}} />
		<Note />
	</>
);

// ───────── chat ─────────
const Chat = ({p, d}: {p: Ctx; d: any}) => (
	<>
		<R p={p} style={{...card, width: 960, overflow: 'hidden'}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '20px 32px', borderBottom: '2px solid #EEEAE2', fontSize: 34, fontWeight: 800}}>
				<Ic n="Sparkles" s={38} c={p.accent} />
				{d.app}
			</div>
			<div style={{padding: '26px 30px 30px', display: 'flex', flexDirection: 'column', gap: 20, minHeight: d.min ?? 300}}>
				{d.msgs.map((m: any, i: number) => (
					<R key={i} p={p} a={m} from={0.85} style={{alignSelf: m.who === 'me' ? 'flex-end' : 'flex-start', maxWidth: 780, fontSize: 40, fontWeight: 700, lineHeight: 1.45, padding: '16px 30px', borderRadius: 30, background: m.tone === 'bad' ? '#FDE7E7' : m.who === 'me' ? '#16141C' : '#F1EEE8', color: m.tone === 'bad' ? RED : m.who === 'me' ? '#fff' : C.ink, whiteSpace: 'pre-line'}}>
						{m.to ? (
							<span style={{position: 'relative', display: 'inline-block'}}>
								<span style={{visibility: 'hidden'}}>{m.text}</span>
								<span style={{position: 'absolute', left: 0, top: 0, right: 0, bottom: 0}}>{typed(p, m.text, m)}</span>
							</span>
						) : (
							m.text
						)}
					</R>
				))}
			</div>
		</R>
		<Stamp p={p} d={d.stamp} style={{marginTop: -44}} />
		<Note />
	</>
);

// ───────── list ─────────
const TONE: Record<string, [string, string]> = {no: ['#FDE7E7', RED], ok: ['#E3F6EC', GREEN], plain: ['#F1EEE8', C.ink]};
const List = ({p, d}: {p: Ctx; d: any}) => (
	<>
		{d.head && (
			<R p={p} style={{fontSize: 44, fontWeight: 900, color: '#fff', background: '#16141C', padding: '10px 36px 14px', borderRadius: 26, maxWidth: 960, textAlign: 'center'}}>
				{d.head}
			</R>
		)}
		{d.rows.map((r: any, i: number) => {
			const [bg, fg] = TONE[r.tone ?? 'plain'];
			return (
				<R key={i} p={p} a={r} style={{...card, width: 940, display: 'flex', alignItems: 'center', gap: 28, padding: d.rows.length > 3 ? '14px 30px' : '22px 30px'}}>
					<div style={{width: 92, height: 92, borderRadius: 28, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
						<Ic n={r.icon} s={54} c={r.tone === 'plain' || !r.tone ? p.accent : fg} />
					</div>
					<div style={{flex: 1, minWidth: 0}}>
						<div style={{fontSize: 44, fontWeight: 800, lineHeight: 1.4}}>{r.text}</div>
						{r.sub && <div style={{fontSize: 29, fontWeight: 600, color: C.grey, lineHeight: 1.4}}>{r.sub}</div>}
					</div>
					{r.tone === 'no' && <Ic n="Ban" s={52} c={RED} />}
					{r.tone === 'ok' && <Ic n="CircleCheck" s={56} c={GREEN} />}
				</R>
			);
		})}
		{d.foot && (
			<R p={p} a={d.foot} style={{fontSize: 36, fontWeight: 800, color: '#fff', background: p.accent, padding: '8px 30px 12px', borderRadius: 20, maxWidth: 960, textAlign: 'center'}}>
				{d.foot.text}
			</R>
		)}
		<Stamp p={p} d={d.stamp} style={{marginTop: -30}} />
	</>
);

// ───────── big ─────────
const Big = ({p, d}: {p: Ctx; d: any}) => (
	<>
		{d.icon && (
			<R p={p} style={{width: 190, height: 190, borderRadius: 95, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 20px 50px rgba(70,40,110,0.28)', transform: `rotate(${Math.sin(p.T * 2) * 4}deg)`}}>
				<Ic n={d.icon} s={110} c={p.accent} />
			</R>
		)}
		<R p={p} style={{...card, width: 960, textAlign: 'center', padding: '30px 34px 38px'}}>
			{d.kicker && <div style={{display: 'inline-block', fontSize: 30, fontWeight: 800, color: '#fff', background: p.accent, padding: '2px 24px 6px', borderRadius: 14, marginBottom: 10}}>{d.kicker}</div>}
			<div style={{fontSize: d.size ?? 76, fontWeight: 900, lineHeight: 1.36, whiteSpace: 'pre-line'}}>{rich(d.head, p.accent)}</div>
			{d.sub && <div style={{fontSize: 34, fontWeight: 600, color: C.grey, marginTop: 8}}>{d.sub}</div>}
		</R>
		{d.chips && (
			<div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 18, width: 980}}>
				{d.chips.map((c: any, i: number) => (
					<R key={i} p={p} a={c} style={{display: 'flex', alignItems: 'center', gap: 12, fontSize: 40, fontWeight: 800, color: '#fff', background: '#16141C', padding: '12px 30px 14px', borderRadius: 24}}>
						{c.icon && <Ic n={c.icon} s={40} c="#FFD23F" />}
						{c.text}
					</R>
				))}
			</div>
		)}
		<Stamp p={p} d={d.stamp} />
	</>
);

// ───────── flow ─────────
const Flow = ({p, d}: {p: Ctx; d: any}) => (
	<>
		{d.head && <R p={p} style={{fontSize: 46, fontWeight: 900, color: '#fff', background: '#16141C', padding: '10px 36px 14px', borderRadius: 26}}>{d.head}</R>}
		{d.nodes.map((n: any, i: number) => (
			<React.Fragment key={i}>
				{i > 0 && (
					<R p={p} a={n} style={{marginTop: -8, marginBottom: -8}}>
						<Ic n="ArrowDown" s={64} c="#16141C" w={3.4} />
					</R>
				)}
				<R p={p} a={n} style={{...card, width: 820, display: 'flex', alignItems: 'center', gap: 30, padding: '22px 36px', background: n.tone === 'no' ? '#FDE7E7' : '#fff'}}>
					<Ic n={n.icon} s={76} c={n.tone === 'no' ? RED : p.accent} />
					<div>
						<div style={{fontSize: 46, fontWeight: 900, lineHeight: 1.4, color: n.tone === 'no' ? RED : C.ink}}>{n.label}</div>
						{n.sub && <div style={{fontSize: 30, fontWeight: 600, color: C.grey}}>{n.sub}</div>}
					</div>
				</R>
			</React.Fragment>
		))}
	</>
);

// ───────── compare ─────────
const Compare = ({p, d}: {p: Ctx; d: any}) => (
	<>
		<div style={{display: 'flex', gap: 28, alignItems: 'stretch'}}>
			{[d.left, d.right].map((col: any, i: number) => (
				<R key={i} p={p} a={col.at ? col : undefined} style={{...card, width: 470, overflow: 'hidden', paddingBottom: 26}}>
					<div style={{fontSize: 50, fontWeight: 900, color: '#fff', background: col.color, padding: '18px 0 22px', textAlign: 'center'}}>{col.title}</div>
					{col.items.map((it: any, j: number) => (
						<R key={j} p={p} a={it} style={{display: 'flex', alignItems: 'center', gap: 16, padding: '22px 22px 0', fontSize: 38, fontWeight: 800, lineHeight: 1.4}}>
							<Ic n={it.icon} s={50} c={col.color} />
							<div>{it.text}</div>
						</R>
					))}
				</R>
			))}
		</div>
		<Stamp p={p} d={d.stamp} />
	</>
);

// ───────── quiz: ฟังแล้วทาย ─────────
const Quiz = ({p, d}: {p: Ctx; d: any}) => (
	<>
		<R p={p} style={{width: 900, borderRadius: 40, padding: '30px 0 34px', background: 'linear-gradient(160deg, #221E33, #0F0D18)', boxShadow: '0 0 0 6px rgba(255,255,255,0.75), 0 30px 70px rgba(30,10,60,0.4)', textAlign: 'center', color: '#fff'}}>
			<div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, fontSize: 40, fontWeight: 800, marginBottom: 20}}>
				<Ic n="Volume2" s={50} c="#FFD23F" />
				{d.title}
			</div>
			<Bars t={p.T} n={27} w={16} h={150} color="#FFD23F" />
		</R>
		<div style={{display: 'flex', gap: 30}}>
			{d.options.map((o: any, i: number) => (
				<R key={i} p={p} a={o} style={{...card, width: 420, textAlign: 'center', padding: '22px 0 28px'}}>
					<div style={{display: 'flex', justifyContent: 'center'}}>
						<Ic n={o.icon} s={90} c={p.accent} />
					</div>
					<div style={{fontSize: 50, fontWeight: 900, marginTop: 6}}>{o.text}</div>
				</R>
			))}
		</div>
	</>
);

// ───────── file ─────────
const File = ({p, d}: {p: Ctx; d: any}) => (
	<>
		<R p={p} style={{width: 960, borderRadius: 34, overflow: 'hidden', background: '#1E1E1E', boxShadow: '0 0 0 6px rgba(255,255,255,0.75), 0 30px 70px rgba(30,10,60,0.35)'}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '20px 30px', background: '#2C2C2E', color: '#fff', fontSize: 34, fontWeight: 700, fontFamily: F.mono}}>
				<Ic n="FileText" s={38} c="#FFD23F" />
				{d.name}
			</div>
			<div style={{padding: '22px 34px 30px', display: 'flex', flexDirection: 'column', gap: 12}}>
				{d.lines.map((l: any, i: number) => (
					<R key={i} p={p} a={l.at ? l : undefined} from={0.95} style={{fontSize: 36, fontWeight: 600, lineHeight: 1.55, fontFamily: F.mono, color: l.tone === 'head' ? '#7FE3B0' : l.tone === 'hi' ? '#FFD23F' : l.tone === 'bad' ? '#FF8A8A' : l.tone === 'dim' ? '#8E8B85' : '#EDEAE3', minHeight: 56}}>
						{l.at ? typed(p, l.text, l) : l.text}
					</R>
				))}
			</div>
		</R>
		{d.foot && <R p={p} a={d.foot} style={{fontSize: 38, fontWeight: 800, color: '#fff', background: p.accent, padding: '8px 30px 12px', borderRadius: 20}}>{d.foot.text}</R>}
		<Stamp p={p} d={d.stamp} />
	</>
);

// ───────── audio ─────────
const Audio = ({p, d}: {p: Ctx; d: any}) => (
	<>
		<R p={p} style={{...card, width: 940, padding: '30px 36px 34px'}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 24}}>
				<div style={{width: 110, height: 110, borderRadius: 55, background: p.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
					<Ic n={d.icon ?? 'Play'} s={60} c="#fff" />
				</div>
				<div>
					<div style={{fontSize: 46, fontWeight: 900, lineHeight: 1.4}}>{d.title}</div>
					<div style={{fontSize: 30, fontWeight: 600, color: C.grey}}>{d.sub}</div>
				</div>
			</div>
			<div style={{marginTop: 22}}>
				<Bars t={p.T} n={34} w={14} h={110} color={p.accent} />
			</div>
		</R>
		{(d.lines ?? []).map((l: any, i: number) => (
			<R key={i} p={p} a={l} style={{alignSelf: i % 2 ? 'flex-end' : 'flex-start', margin: '0 70px', display: 'flex', alignItems: 'center', gap: 16, background: i % 2 ? '#16141C' : '#fff', color: i % 2 ? '#fff' : C.ink, borderRadius: 30, padding: '14px 30px 18px', fontSize: 40, fontWeight: 800, boxShadow: '0 16px 34px rgba(30,15,60,0.25)'}}>
				{l.icon && <Ic n={l.icon} s={46} c={i % 2 ? '#FFD23F' : p.accent} />}
				{l.text}
			</R>
		))}
		<Stamp p={p} d={d.stamp} />
	</>
);

// ───────── talk: แปลสด ─────────
const Talk = ({p, d}: {p: Ctx; d: any}) => (
	<>
		{d.head && <R p={p} style={{display: 'flex', alignItems: 'center', gap: 14, fontSize: 40, fontWeight: 900, color: '#fff', background: '#16141C', padding: '10px 34px 14px', borderRadius: 26}}><Ic n="Headphones" s={46} c="#FFD23F" />{d.head}</R>}
		{d.bubbles.map((b: any, i: number) => (
			<R key={i} p={p} a={b} style={{...card, width: 800, alignSelf: b.side === 'r' ? 'flex-end' : 'flex-start', margin: '0 60px', padding: '18px 32px 24px'}}>
				<div style={{fontSize: 26, fontWeight: 800, color: p.accent}}>{b.lang}</div>
				<div style={{fontSize: 44, fontWeight: 800, lineHeight: 1.45}}>{b.text}</div>
				<R p={p} a={{at: b.tr_at}} style={{marginTop: 8, borderTop: '3px dashed #DDD8CE', paddingTop: 10, fontSize: 40, fontWeight: 800, color: GREEN, lineHeight: 1.45}}>
					{b.tr}
				</R>
			</R>
		))}
		<Note />
	</>
);

// ───────── browser ─────────
const Cursor: React.FC<{x: number; y: number}> = ({x, y}) => (
	<div style={{position: 'absolute', left: x, top: y}}>
		<svg width={48} height={56} viewBox="0 0 24 28" style={{filter: 'drop-shadow(0 4px 5px rgba(0,0,0,0.35))'}}>
			<path d="M2 2 L2 23 L7.6 17.8 L11.2 26 L15.4 24.2 L11.8 16.4 L19.5 16.2 Z" fill={C.orange} stroke="#fff" strokeWidth={1.8} strokeLinejoin="round" />
		</svg>
		<div style={{position: 'absolute', left: 34, top: 44, background: C.orange, color: '#fff', fontSize: 22, fontWeight: 800, padding: '3px 12px', borderRadius: 10}}>AI</div>
	</div>
);
const Browser = ({p, d}: {p: Ctx; d: any}) => {
	const rows: any[] = d.fields ?? d.rows ?? [];
	const stops = [...rows, ...(d.button ? [d.button] : [])];
	const rowY = (i: number) => (d.task ? 270 : 140) + i * 112;
	let cx = 800;
	let cy = 520;
	stops.forEach((r, i) => {
		const k = prog(p.t, p.at(r.at) - 0.4, 0.4);
		cx = lerp(cx, d.button && i === rows.length ? 520 : d.fields ? 560 + (i % 2) * 90 : 800, k);
		cy = lerp(cy, rowY(i) + 30, k);
	});
	return (
		<>
			<R p={p} style={{...card, width: 960, position: 'relative', overflow: 'hidden'}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '20px 28px', background: '#EDEAE3'}}>
					{[RED, '#FFC53D', GREEN].map((c) => <div key={c} style={{width: 22, height: 22, borderRadius: 11, background: c}} />)}
					<div style={{flex: 1, marginLeft: 12, background: '#fff', borderRadius: 16, padding: '6px 22px', fontSize: 28, fontWeight: 600, color: C.grey}}>{d.url}</div>
				</div>
				<div style={{padding: '22px 32px 32px'}}>
					{d.task && (
						<R p={p} a={d.task} style={{display: 'flex', alignItems: 'center', gap: 16, height: 106, marginBottom: 24, padding: '0 26px', borderRadius: 24, background: '#16141C', color: '#fff', fontSize: 36, fontWeight: 800}}>
							<Ic n="Sparkles" s={40} c="#FFD23F" />
							{typed(p, d.task.text, d.task)}
						</R>
					)}
					{d.fields?.map((f: any, i: number) => (
						<div key={i} style={{display: 'flex', alignItems: 'center', height: 100, marginBottom: 12, gap: 20}}>
							<div style={{width: 250, fontSize: 34, fontWeight: 700, color: C.grey}}>{f.label}</div>
							<div style={{flex: 1, height: 88, borderRadius: 20, border: `4px solid ${p.t >= p.at(f.at) ? C.orange : '#E2DED5'}`, display: 'flex', alignItems: 'center', padding: '0 24px', fontSize: 38, fontWeight: 800}}>
								{p.t >= p.at(f.at) ? typed(p, f.value, f) : ''}
							</div>
						</div>
					))}
					{d.rows?.map((r: any, i: number) => (
						<R key={i} p={p} a={r} style={{display: 'flex', alignItems: 'center', height: 100, marginBottom: 12, padding: '0 28px', borderRadius: 22, background: r.best ? '#E3F6EC' : '#F1EEE8', fontSize: 40, fontWeight: 800}}>
							<div style={{flex: 1}}>{r.name}</div>
							<div style={{color: r.best ? GREEN : C.ink}}>{r.value}</div>
							{r.best && <div style={{marginLeft: 18}}><Ic n="CircleCheck" s={48} c={GREEN} /></div>}
						</R>
					))}
					{d.button && (
						<R p={p} style={{height: 92, borderRadius: 22, background: p.t >= p.at(d.button.at) ? p.accent : '#CFCBC2', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 900}}>
							{d.button.text}
						</R>
					)}
				</div>
				<Cursor x={cx} y={cy} />
			</R>
			<Stamp p={p} d={d.stamp} style={{marginTop: -30}} />
			<Note />
		</>
	);
};

// ───────── upload ─────────
const Upload = ({p, d}: {p: Ctx; d: any}) => (
	<>
		<R p={p} style={{...card, width: 940, padding: '28px 32px 32px'}}>
			<div style={{fontSize: 40, fontWeight: 900, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 14}}>
				<Ic n="NotebookPen" s={46} c={p.accent} />
				{d.title}
			</div>
			{d.files.map((f: any, i: number) => (
				<R key={i} p={p} a={f} style={{display: 'flex', alignItems: 'center', gap: 22, padding: '16px 26px', marginBottom: 14, borderRadius: 22, background: '#F1EEE8', fontSize: 38, fontWeight: 800}}>
					<Ic n={f.icon} s={52} c={p.accent} />
					{f.name}
				</R>
			))}
			{d.button && (
				<R p={p} a={d.button} style={{marginTop: 6, height: 100, borderRadius: 50, background: p.accent, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, fontSize: 44, fontWeight: 900}}>
					<Ic n="AudioLines" s={52} c="#fff" />
					{d.button.text}
				</R>
			)}
		</R>
		<Stamp p={p} d={d.stamp} />
	</>
);

// ───────── cta ─────────
const Cta = ({p, d}: {p: Ctx; d: any}) => {
	const pressed = p.t >= p.at(d.follow.at);
	const sent = p.t >= p.at(d.send.at);
	const word = sent ? '' : typed(p, d.word, d.type);
	return (
		<>
			<R p={p} style={{...card, width: 860, padding: '28px 34px', display: 'flex', alignItems: 'center', gap: 26}}>
				<div style={{width: 120, height: 120, borderRadius: 60, background: p.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
					<Ic n={p.channel.icon || 'Sprout'} s={74} c="#fff" />
				</div>
				<div style={{flex: 1}}>
					<div style={{fontSize: 46, fontWeight: 900}}>{p.channel.channel_name}</div>
					<div style={{fontSize: 30, fontWeight: 600, color: C.grey}}>{p.channel.tagline}</div>
				</div>
				<div style={{fontSize: 38, fontWeight: 900, padding: '16px 34px', borderRadius: 24, background: pressed ? '#EDEAE3' : '#16141C', color: pressed ? C.ink : '#fff', transform: `scale(${pressed ? 0.9 + 0.1 * popK(p.t, p.at(d.follow.at)) : 1})`}}>
					{pressed ? 'ติดตามแล้ว ✓' : 'ติดตาม'}
				</div>
			</R>
			<R p={p} style={{...card, width: 960, padding: '30px 32px 34px'}}>
				<div style={{fontSize: 46, fontWeight: 900, textAlign: 'center', lineHeight: 1.45, marginBottom: 20, textWrap: 'balance' as any}}>{rich(d.prompt, p.accent)}</div>
				<R p={p} a={d.send} style={{display: 'flex', gap: 18, alignItems: 'center', marginBottom: 20}}>
					<div style={{width: 72, height: 72, borderRadius: 36, background: '#FFD23F', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
						<Ic n="User" s={44} />
					</div>
					<div style={{fontSize: 40, fontWeight: 800, background: '#F1EEE8', borderRadius: 26, padding: '10px 30px 14px'}}>{d.word}</div>
					<Ic n="Heart" s={50} c={RED} />
				</R>
				<div style={{display: 'flex', alignItems: 'center', gap: 18}}>
					<div style={{flex: 1, height: 96, borderRadius: 48, border: '4px solid #E2DED5', display: 'flex', alignItems: 'center', padding: '0 34px', fontSize: 38, fontWeight: 700, color: word ? C.ink : C.grey}}>
						{word || 'เพิ่มความคิดเห็น…'}
					</div>
					<div style={{width: 96, height: 96, borderRadius: 48, background: p.accent, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
						<Ic n="Send" s={48} c="#fff" />
					</div>
				</div>
			</R>
		</>
	);
};

// ───────── course: โปรโมตคอร์ส + ลิงก์ (มีอนิเมชันไทม์ไลน์วิดีโอ) ─────────
const BLOCKS: [number, string][] = [[150, '#FFD23F'], [90, '#7FE3B0'], [210, '#FF8FA3'], [120, '#8EC5FF'], [180, '#C7A6FF'], [100, '#FFB26B']];
const Course = ({p, d}: {p: Ctx; d: any}) => {
	const play = (p.T * 0.45) % 1;
	const ring = 10 + 8 * Math.sin(p.T * 6);
	let x = 18;
	return (
		<>
			<R p={p} style={{...card, width: 960, padding: '30px 36px 34px'}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 24}}>
					<div style={{width: 118, height: 118, borderRadius: 59, background: p.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 ${ring}px ${p.accent}33`, transform: `rotate(${Math.sin(p.T * 3) * 6}deg)`}}>
						<Ic n={d.icon || 'GraduationCap'} s={72} c="#fff" />
					</div>
					<div style={{flex: 1}}>
						<div style={{fontSize: 50, fontWeight: 900, lineHeight: 1.3}}>{rich(d.head, p.accent)}</div>
						<div style={{fontSize: 32, fontWeight: 600, color: C.grey}}>{d.sub}</div>
					</div>
					<Ic n="Sparkles" s={64} c="#F2A900" w={2.2} />
				</div>
				<div style={{position: 'relative', marginTop: 26, height: 168, borderRadius: 26, background: '#16141C', overflow: 'hidden'}}>
					{BLOCKS.map(([w, c], i) => {
						const k = prog(p.t, 0.15 + i * 0.12, 0.35);
						const left = x;
						x += w + 12;
						return <div key={i} style={{position: 'absolute', left, top: 28, width: w * k, height: 112, borderRadius: 18, background: c, opacity: 0.95}} />;
					})}
					<div style={{position: 'absolute', left: 18 + play * 870, top: 8, width: 6, height: 152, borderRadius: 3, background: '#fff', boxShadow: '0 0 18px rgba(255,255,255,0.9)'}} />
					<div style={{position: 'absolute', left: 8 + play * 870, top: 4, width: 26, height: 26, borderRadius: 13, background: '#fff'}} />
				</div>
				<div style={{display: 'flex', gap: 14, marginTop: 22, flexWrap: 'wrap'}}>
					{(d.chips ?? []).map((c: any, i: number) => (
						<R key={i} p={p} a={c} style={{display: 'flex', alignItems: 'center', gap: 10, fontSize: 34, fontWeight: 800, background: '#F1EEE8', borderRadius: 22, padding: '8px 22px 10px'}}>
							<Ic n={c.icon} s={36} c={p.accent} />
							{c.text}
						</R>
					))}
				</div>
			</R>
			<R p={p} a={d.url} from={0.5}>
				<div style={{display: 'flex', alignItems: 'center', gap: 18, fontSize: 64, fontWeight: 900, color: '#fff', background: p.accent, padding: '16px 52px 22px', borderRadius: 40, border: '6px solid #fff', boxShadow: '0 20px 46px rgba(40,10,60,0.35)', transform: `scale(${1 + 0.035 * Math.sin(p.T * 6.5)})`}}>
					<Ic n="Globe" s={64} c="#fff" w={2.6} />
					{d.url.text}
				</div>
			</R>
		</>
	);
};

// ───────── repo: การ์ดโปรเจกต์ + เครดิต ─────────
const Repo = ({p, d}: {p: Ctx; d: any}) => (
	<>
		<R p={p} style={{...card, width: 960, padding: '28px 36px 32px'}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 16}}>
				<Ic n="Github" s={56} />
				<div style={{fontSize: 38, fontWeight: 700, color: C.grey, fontFamily: F.mono, whiteSpace: 'nowrap'}}>
					{d.owner}/<span style={{color: C.ink, fontWeight: 800}}>{d.name}</span>
				</div>
			</div>
			<div style={{fontSize: 42, fontWeight: 800, lineHeight: 1.45, marginTop: 16}}>{rich(d.desc, p.accent)}</div>
			<div style={{display: 'flex', gap: 14, marginTop: 20, flexWrap: 'wrap'}}>
				{(d.pills ?? []).map((x: any, i: number) => (
					<R key={i} p={p} a={x} style={{display: 'flex', alignItems: 'center', gap: 10, fontSize: 34, fontWeight: 800, background: '#F1EEE8', borderRadius: 22, padding: '8px 22px 10px'}}>
						<Ic n={x.icon} s={36} c={x.icon === 'Star' ? '#F2A900' : p.accent} />
						{x.text}
					</R>
				))}
			</div>
		</R>
		{d.cmd && (
			<R p={p} a={d.cmd} style={{width: 960, borderRadius: 26, background: '#1E1E1E', padding: '20px 30px 24px', boxShadow: '0 0 0 6px rgba(255,255,255,0.75), 0 24px 54px rgba(30,10,60,0.32)', fontFamily: F.mono, fontSize: 31, fontWeight: 600, color: '#EDEAE3', lineHeight: 1.5, minHeight: 90}}>
				<span style={{color: '#7FE3B0'}}>$ </span>
				{typed(p, d.cmd.text, d.cmd)}
			</R>
		)}
		<Stamp p={p} d={d.stamp} />
		<div style={{alignSelf: 'flex-end', marginRight: 60, display: 'flex', alignItems: 'center', gap: 10, fontFamily: F.mono, fontSize: 28, fontWeight: 700, color: '#fff', background: 'rgba(22,20,28,0.78)', padding: '6px 20px 8px', borderRadius: 14}}><span style={{color: '#FFD23F'}}>Cr</span>{d.cr}</div>
	</>
);

// ───────── image: รูปหรือคลิปของเราเอง (ไฟล์อยู่ใน remotion/public/) ─────────
const Picture = ({p, d}: {p: Ctx; d: any}) => {
	const {fps} = useVideoConfig();
	const video = /\.(mp4|webm|mov)$/i.test(d.src);
	const fill: React.CSSProperties = {width: '100%', height: '100%', objectFit: d.fit ?? 'contain'};
	return (
		<>
			{d.head && <R p={p} style={{fontSize: 44, fontWeight: 900, color: '#fff', background: '#16141C', padding: '10px 36px 14px', borderRadius: 26, maxWidth: 960, textAlign: 'center'}}>{rich(d.head)}</R>}
			<R p={p} style={{...card, width: 940, height: d.height ?? 500, overflow: 'hidden'}}>
				{video ? (
					<Sequence from={Math.round((p.T - p.t) * fps)} layout="none">
						<OffthreadVideo muted src={staticFile(d.src)} style={fill} />
					</Sequence>
				) : (
					<Img src={staticFile(d.src)} style={{...fill, transform: `scale(${1 + 0.05 * clamp(p.t / 8)})`}} />
				)}
			</R>
			{d.caption && <R p={p} a={d.caption} style={{fontSize: 40, fontWeight: 800, color: '#fff', background: p.accent, padding: '8px 30px 12px', borderRadius: 20, maxWidth: 940, textAlign: 'center'}}>{d.caption.text}</R>}
			<Stamp p={p} d={d.stamp} />
			{d.cr && <div style={{alignSelf: 'flex-end', marginRight: 70, fontFamily: F.mono, fontSize: 26, fontWeight: 700, color: '#fff', background: 'rgba(22,20,28,0.78)', padding: '4px 18px 6px', borderRadius: 12}}><span style={{color: '#FFD23F'}}>Cr </span>{d.cr}</div>}
		</>
	);
};

const KINDS: Record<string, (x: {p: Ctx; d: any}) => React.ReactNode> = {image: Picture, call: Call, chat: Chat, list: List, big: Big, flow: Flow, compare: Compare, quiz: Quiz, file: File, audio: Audio, talk: Talk, browser: Browser, upload: Upload, repo: Repo, cta: Cta, course: Course};

export const SceneView: React.FC<{p: Ctx; kind: string; data: any; hook: boolean}> = ({p, kind, data, hook}) => {
	const K = KINDS[kind] as React.FC<{p: Ctx; d: any}>;
	return (
		<div style={{position: 'absolute', left: 0, top: hook ? 56 : 46, width: 1080, height: hook ? 712 : 826, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, fontFamily: F.sans, color: C.ink, transform: `scale(${(hook ? 1.03 : 1.08) + 0.025 * clamp(p.t / 9)})`}}>
			<K p={p} d={data} />
		</div>
	);
};
