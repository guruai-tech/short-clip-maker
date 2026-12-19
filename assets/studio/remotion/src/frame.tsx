import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, F} from './theme';
import {Mascot, MascotConfig} from './mascot';
import {Pop, clamp, lerp, popK, prog} from './ui';

export type Scene = {id: string; start: number; end: number; voiceEnd: number; sents: {t: number; end: number; text: string}[]};
export type Timeline = {fps: number; total: number; frames: number; scenes: Scene[]; mouth: number[]};
export type SP = {
	t: number; // วินาทีนับจากเริ่มฉาก
	T: number; // เวลาจริงของคลิป
	s: (i: number) => number;
	at: (a: number[]) => number; // [ประโยคที่, สัดส่วนในประโยค] -> วินาทีในฉาก
};
export type Theme = {pill: string; accent: string; bg: string};

export const card: React.CSSProperties = {background: '#fff', borderRadius: 34, boxShadow: '0 0 0 6px rgba(255,255,255,0.75), 0 26px 60px rgba(70,40,110,0.26)', color: C.ink, fontFamily: F.sans};

const ZOOMS = [
	[1.02, 0],
	[1.17, -14],
	[1.07, 18],
	[1.22, 6],
	[1.0, 0],
	[1.13, 20],
];

type Sent = {a: number; b: number; text: string; scene: string};
const flatten = (tl: Timeline): Sent[] => {
	const all = tl.scenes.flatMap((sc) => sc.sents.map((s) => ({a: sc.start + s.t, b: 0, text: s.text, scene: sc.id})));
	all.forEach((s, i) => (s.b = i + 1 < all.length ? all[i + 1].a : tl.total));
	return all;
};

const Presenter: React.FC<{G: number; frame: number; tl: Timeline; sents: Sent[]; happyAt: number[][]; mascot?: MascotConfig}> = ({G, frame, tl, sents, happyAt, mascot}) => {
	const idx = Math.max(0, sents.filter((s) => G >= s.a - 0.05).length - 1);
	const cur = ZOOMS[idx % ZOOMS.length];
	const prev = ZOOMS[(idx + ZOOMS.length - 1) % ZOOMS.length];
	const k = idx === 0 ? 1 : prog(G, sents[idx].a - 0.05, 0.16);
	const scale = lerp(prev[0], cur[0], k) + clamp((G - sents[idx].a) / 4) * 0.035;
	const dx = lerp(prev[1], cur[1], k);
	const hop = Math.sin(Math.PI * clamp((G - sents[idx].a) / 0.3)) * (idx % 2 ? 16 : 34);
	const happy = happyAt.some(([a, b]) => G >= a && G < b) ? 1 : 0;
	const tilt = Math.sin(G * 1.9) * 1.6 + (idx % 3 === 1 ? -2.5 : idx % 3 === 2 ? 2.5 : 0) * k;
	const look = idx % 4 === 2 ? 0.5 : idx % 5 === 3 ? -0.5 : 0;
	return (
		<div style={{position: 'absolute', left: 0, top: 980, width: 1080, height: 940, overflow: 'hidden'}}>
			<div style={{position: 'absolute', left: 0, top: -980, width: 1080, height: 1920, transformOrigin: '540px 1500px', transform: `translateX(${dx}px) scale(${scale})`}}>
				<div style={{position: 'absolute', left: -200, top: 860, width: 1480, height: 1160, background: 'linear-gradient(115deg, #8FC9DA 0%, #C3B4E3 45%, #EDB9C9 75%, #F3CDB8 100%)'}} />
				<div style={{position: 'absolute', left: 760, top: 1020, width: 560, height: 560, borderRadius: 280, background: 'radial-gradient(circle, rgba(255,236,190,0.95), rgba(255,236,190,0) 68%)'}} />
				<svg width={300} height={700} viewBox="0 0 300 700" style={{position: 'absolute', left: 800, top: 1090, filter: 'blur(2.5px)'}}>
					<path d="M80 40 H220 L262 220 H38 Z" fill="#FFF3E0" />
					{[70, 100, 130, 160, 190, 220].map((x) => <path key={x} d={`M${x + 8} 42 L${(x - 150) * 1.5 + 158} 218`} stroke="#EBD4BC" strokeWidth={5} />)}
					<rect x={144} y={220} width={12} height={470} fill="#B98F6B" />
				</svg>
				<div style={{position: 'absolute', left: -20, top: 1180, width: 250, height: 18, background: '#A8886E', filter: 'blur(3px)'}} />
				{[['#D7263D', 30, 90], ['#FFD23F', 66, 112], ['#2F6FEB', 102, 78], ['#2FB7A0', 140, 100]].map(([c, x, h]) => (
					<div key={String(x)} style={{position: 'absolute', left: Number(x), top: 1180 - Number(h), width: 30, height: Number(h), background: String(c), opacity: 0.75, borderRadius: 4, filter: 'blur(3px)'}} />
				))}
				<div style={{position: 'absolute', left: 190, top: 1390, width: 700, height: 560, borderRadius: '190px 190px 40px 40px', background: 'linear-gradient(160deg, #6F6B7E, #46435A)', boxShadow: '0 20px 50px rgba(40,20,60,0.3)', filter: 'blur(1.5px)'}} />
				<Mascot x={540} y={1795} size={660} mouth={Math.min(1, ((tl.mouth[frame] as number) ?? 0) * 1.1)} happy={happy} look={look} hop={hop} tilt={tilt} T={G} config={mascot} />
				<div style={{position: 'absolute', left: -200, top: 1752, width: 1480, height: 260, background: 'linear-gradient(#C98F62, #9C6744)', boxShadow: '0 -10px 30px rgba(60,30,20,0.18)'}} />
				<div style={{position: 'absolute', left: -200, top: 1752, width: 1480, height: 14, background: '#E2AF82'}} />
				<svg width={260} height={380} viewBox="0 0 260 380" style={{position: 'absolute', left: 850, top: 1520}}>
					<path d="M250 360 L150 250 L96 130" stroke="#2B2933" strokeWidth={16} fill="none" strokeLinecap="round" strokeLinejoin="round" />
					<g transform="rotate(-32 70 90)">
						<rect x={36} y={30} width={70} height={126} rx={35} fill="#34323E" />
						<rect x={36} y={30} width={70} height={62} rx={31} fill="#57546A" />
						{[46, 58, 70].map((y) => <rect key={y} x={46} y={y} width={50} height={5} rx={2} fill="#2B2933" />)}
						<rect x={40} y={106} width={62} height={10} fill={C.orange} />
					</g>
				</svg>
			</div>
		</div>
	);
};

export const rich = (text: string, color = '#FFD23F') => text.split(/\[\[|\]\]/).map((x, i) => (i % 2 ? <span key={i} style={{color}}>{x}</span> : <React.Fragment key={i}>{x}</React.Fragment>));

/** โครงคลิปของช่อง: ครึ่งบนเนื้อหา (เลื่อนเปลี่ยนฉาก) ครึ่งล่างมาสคอต คำบรรยายตรงรอยต่อ หัวเรื่องช่วงเปิด */
export const Frame: React.FC<{
	tl: Timeline;
	theme: Theme;
	render: (id: string, p: SP) => React.ReactNode;
	title: [string, string];
	mascot?: MascotConfig;
}> = ({tl, theme, render, title, mascot}) => {
	const frame = useCurrentFrame();
	const G = frame / tl.fps;
	const sents = flatten(tl);
	const hook = tl.scenes[0];
	const props = (sc: Scene): SP => ({
		t: G - sc.start,
		T: G,
		s: (i) => sc.sents[i].t,
		at: ([i, k]) => lerp(sc.sents[i].t, sc.sents[i].end, k),
	});
	const cur = sents.find((s) => G >= s.a - 0.05 && G < s.b - 0.05);
	const ck = cur ? popK(G, cur.a - 0.05, 0.22) : 0;
	const titleOut = prog(G, hook.end - 0.18, 0.18);
	const second = hook.start + (hook.sents[1] ?? hook.sents[0]).t;
	const last = tl.scenes[tl.scenes.length - 1];
	return (
		<AbsoluteFill style={{background: theme.bg, overflow: 'hidden'}}>
			<div style={{position: 'absolute', left: -200 + Math.sin(G * 0.35) * 120, top: -150, width: 800, height: 800, borderRadius: 400, background: 'radial-gradient(circle, rgba(255,255,255,0.55), rgba(255,255,255,0) 68%)'}} />
			<div style={{position: 'absolute', left: 520 - Math.sin(G * 0.28) * 140, top: 420, width: 760, height: 760, borderRadius: 380, background: 'radial-gradient(circle, rgba(255,190,215,0.6), rgba(255,190,215,0) 68%)'}} />
			{tl.scenes.map((sc, i) => {
				const first = i === 0;
				const isLast = i === tl.scenes.length - 1;
				if ((!first && G < sc.start - 0.14) || (!isLast && G >= sc.end + 0.16)) return null;
				const enter = first ? 1 : prog(G, sc.start - 0.14, 0.3);
				const exit = isLast ? 0 : prog(G, sc.end - 0.14, 0.3);
				const moving = Math.max(Math.sin(Math.PI * enter), Math.sin(Math.PI * exit));
				return (
					<AbsoluteFill key={sc.id} style={{transform: `translateX(${(1 - enter) * 1110 - exit * 1110}px) scale(${1 - moving * 0.08})`, transformOrigin: '540px 500px', filter: moving > 0.02 ? `blur(${moving * 14}px)` : undefined}}>
						{render(sc.id, props(sc))}
					</AbsoluteFill>
				);
			})}
			<Presenter G={G} frame={frame} tl={tl} sents={sents} mascot={mascot} happyAt={[[second, hook.end], [last.start + (last.sents[1] ?? last.sents[0]).t, tl.total]]} />
			<div style={{position: 'absolute', left: 0, top: 976, width: 1080, height: 6, background: 'rgba(255,255,255,0.85)'}} />
			{G < hook.end && (
				<div style={{position: 'absolute', left: 0, top: 790, width: 1080, textAlign: 'center', fontFamily: F.sans, opacity: 1 - titleOut, transform: `scale(${1 - titleOut * 0.2})`, transformOrigin: '540px 100px'}}>
					<div style={{display: 'inline-block', fontSize: 66, fontWeight: 900, color: '#fff', background: theme.pill, padding: '8px 40px 14px', borderRadius: 30, transform: `scale(${0.7 + 0.3 * popK(G + 0.16, 0, 0.4)}) rotate(-2deg)`, boxShadow: '0 18px 40px rgba(120,10,30,0.4)'}}>{title[0]}</div>
					<Pop t={G} at={second} style={{fontSize: 104, fontWeight: 900, color: '#16141C', WebkitTextStroke: '16px #fff', paintOrder: 'stroke fill', lineHeight: 1.5}}>
						{rich(title[1], theme.accent)}
					</Pop>
				</div>
			)}
			{cur && cur.scene !== hook.id && (
				<div style={{position: 'absolute', left: 0, top: 888, width: 1080, height: 190, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
					<div style={{maxWidth: 940, textAlign: 'center', fontFamily: F.sans, fontSize: 50, fontWeight: 800, lineHeight: 1.38, color: '#fff', background: 'rgba(22,20,28,0.93)', padding: '14px 36px 16px', borderRadius: 30, boxShadow: '0 16px 36px rgba(30,15,50,0.3)', transform: `translateY(${(1 - ck) * 18}px) scale(${0.86 + 0.14 * ck})`, textWrap: 'balance' as any}}>
						{rich(cur.text)}
					</div>
				</div>
			)}
			<div style={{position: 'absolute', left: 0, top: 0, height: 9, width: 1080 * (frame / (tl.frames - 1)), background: theme.accent}} />
		</AbsoluteFill>
	);
};
