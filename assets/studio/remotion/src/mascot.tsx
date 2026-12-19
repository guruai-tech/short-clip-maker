import React from 'react';
import {Img, staticFile} from 'remotion';

/** มาสคอตตัวอย่าง: น้องต้นกล้า (วาดด้วย SVG ปากขยับตามเสียงจริง)
 *  อยากได้ตัวของตัวเอง: ให้ AI แก้รูป SVG ในไฟล์นี้ หรือใช้ภาพ PNG พื้นใสโดยตั้ง mascot ใน channel.json */
export type MascotConfig = {type?: string; closed?: string; open?: string};
export type MascotState = {
	x: number; // กึ่งกลางล่างของตัว (px)
	y: number; // ขอบล่างของตัว (px)
	size: number; // กว้างของ svg
	mouth: number; // 0..1 ความดังของเสียง
	happy: number; // 0..1 ตาโค้งยิ้ม
	look: number; // -1..1 มองซ้ายขวา
	hop: number; // px ที่ลอยขึ้น
	tilt: number; // องศา
	T: number; // เวลาจริง (วินาที)
	opacity?: number;
	config?: MascotConfig;
};

const blink = (T: number) => {
	const p = (T + 0.7) % 3.6;
	return p < 0.14 ? Math.abs(p - 0.07) / 0.07 : 1; // 1 = ลืมตา
};

export const Mascot: React.FC<MascotState> = ({x, y, size, mouth, happy, look, hop, tilt, T, opacity = 1, config}) => {
	if (size <= 1 || opacity <= 0.01) return null;
	const bob = Math.sin(T * 2.3) * 0.018;
	const open = Math.min(1, mouth);
	const eyeY = 1 - (1 - blink(T)) * 0.92;
	const lx = look * 5;
	const sway = Math.sin(T * 2.2) * 4 + open * 3; // ใบไหวเบาๆ และเด้งตอนพูด
	if (config?.type === 'image' && config.closed) {
		const src = open > 0.3 && config.open ? config.open : config.closed;
		return (
			<div style={{position: 'absolute', left: x - size / 2, top: y - size - hop, width: size, height: size, opacity, transform: `rotate(${tilt}deg) scale(${1 - bob * 0.6}, ${1 + bob + open * 0.025})`, transformOrigin: '50% 100%'}}>
				<Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%'}} />
			</div>
		);
	}
	return (
		<div style={{position: 'absolute', left: x - size / 2, top: y - size - hop, width: size, height: size, opacity, transform: `rotate(${tilt}deg)`, transformOrigin: '50% 100%', pointerEvents: 'none'}}>
			{/* เงาใต้ตัว ยิ่งลอยยิ่งเล็ก */}
			<div style={{position: 'absolute', left: size * 0.16, width: size * 0.68, top: size * 0.92 + hop, height: size * 0.07, borderRadius: '50%', background: 'rgba(40,20,10,0.16)', filter: 'blur(6px)', transform: `scale(${Math.max(0.5, 1 - hop / (size * 1.2))})`}} />
			<svg viewBox="0 0 200 200" width={size} height={size} style={{overflow: 'visible', transform: `scale(${1 - bob * 0.6}, ${1 + bob})`, transformOrigin: '50% 100%'}}>
				{/* ก้านกับใบอ่อนบนหัว */}
				<g style={{transform: `rotate(${sway}deg)`, transformOrigin: '100px 62px'}} stroke="#1f4d36" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round">
					<path d="M100 62 Q96 48 101 36" fill="none" strokeWidth={8} />
					<path d="M101 38 C84 6 44 8 36 28 C52 54 88 56 101 38 Z" fill="#8bd34a" />
					<path d="M101 38 C114 4 156 0 170 18 C160 46 120 56 101 38 Z" fill="#a6e05f" />
					<path d="M101 38 Q80 30 56 30 M101 38 Q122 24 148 20" fill="none" strokeWidth={3} />
				</g>
				{/* แขนสั้นๆ */}
				<g stroke="#1f4d36" strokeWidth={6} fill="#4fbf7f">
					<ellipse cx={24} cy={146} rx={12} ry={20} style={{transform: `rotate(${28 + open * 18}deg)`, transformOrigin: '30px 132px'}} />
					<ellipse cx={176} cy={146} rx={12} ry={20} style={{transform: `rotate(${-28 - open * 10}deg)`, transformOrigin: '170px 132px'}} />
				</g>
				{/* ตัว */}
				<path d="M100 58 C150 58 176 98 176 138 C176 174 146 187 100 187 C54 187 24 174 24 138 C24 98 50 58 100 58 Z" fill="#5fcf8c" stroke="#1f4d36" strokeWidth={6} />
				<ellipse cx={100} cy={160} rx={46} ry={22} fill="#b8efc9" opacity={0.75} />
				<path d="M48 104 Q58 80 80 72" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.6} />
				{/* ตา: ปกติเป็นวงกลม ตอนดีใจเป็นเส้นโค้งยิ้ม */}
				<g opacity={1 - happy}>
					<g style={{transform: `scaleY(${eyeY})`, transformOrigin: '100px 116px'}}>
						<circle cx={72 + lx} cy={116} r={11} fill="#173a29" />
						<circle cx={128 + lx} cy={116} r={11} fill="#173a29" />
						<circle cx={76 + lx} cy={112} r={4} fill="#fff" />
						<circle cx={132 + lx} cy={112} r={4} fill="#fff" />
					</g>
				</g>
				<g opacity={happy} stroke="#173a29" strokeWidth={6} fill="none" strokeLinecap="round">
					<path d="M60 122 Q72 106 84 122" />
					<path d="M116 122 Q128 106 140 122" />
				</g>
				<ellipse cx={52} cy={136} rx={11} ry={7} fill="#ff9d96" />
				<ellipse cx={148} cy={136} rx={11} ry={7} fill="#ff9d96" />
				{/* ปาก: ปิด = ยิ้มเล็ก, เปิด = วงรี ขนาดตามเสียง */}
				<path d="M89 138 Q100 148 111 138" stroke="#173a29" strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={1 - Math.min(1, open * 3)} />
				<g opacity={Math.min(1, open * 3)}>
					<ellipse cx={100} cy={140 + open * 2} rx={11 + open * 5} ry={2.5 + open * 13} fill="#173a29" />
					{open > 0.45 && <ellipse cx={100} cy={140 + open * 8} rx={7} ry={open * 5} fill="#ff7a7a" />}
				</g>
			</svg>
		</div>
	);
};
