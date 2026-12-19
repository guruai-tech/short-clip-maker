import React from 'react';
import {Easing} from 'remotion';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const inOut = Easing.bezier(0.65, 0, 0.25, 1);
const back = Easing.out(Easing.back(1.9));
/** 0..1 เริ่มที่ a ใช้เวลา d วินาที */
export const prog = (t: number, a: number, d = 0.3) => inOut(clamp((t - a) / d));
export const popK = (t: number, a: number, d = 0.34) => (t < a ? 0 : back(clamp((t - a) / d)));

export const Pop: React.FC<{t: number; at: number; style?: React.CSSProperties; from?: number; y?: number; children?: React.ReactNode}> = ({t, at, style, from = 0.6, y = 30, children}) => {
	if (t < at) return null;
	const k = popK(t, at);
	return <div style={{...style, opacity: clamp((t - at) / 0.12), transform: `${style?.transform ?? ''} translateY(${(1 - k) * y}px) scale(${from + (1 - from) * k})`}}>{children}</div>;
};
