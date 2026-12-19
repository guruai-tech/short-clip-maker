import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {rich} from './frame';
import {F} from './theme';

/** ปกคลิป: ภาพพื้นหลัง + หัวเรื่อง 2 บรรทัด (ให้เบราว์เซอร์จัดตัวอักษรไทย สระวรรณยุกต์จะไม่เพี้ยน) */
export const Cover: React.FC<{image: string; title: string[]; accent: string}> = ({image, title, accent}) => (
	<AbsoluteFill>
		<Img src={staticFile(image)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
		<div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 760, background: 'linear-gradient(rgba(10,10,30,0.6), rgba(10,10,30,0))'}} />
		<div style={{position: 'absolute', left: 40, right: 40, top: 230, textAlign: 'center', fontFamily: F.sans, fontWeight: 900, color: '#fff'}}>
			{title.map((line, i) => {
				const n = line.replace(/\[\[|\]\]|\p{Mn}/gu, '').length;
				const size = Math.min(n <= 10 ? 128 : 108, Math.floor(940 / (n * 0.62)));
				const marked = line.includes('[[');
				return (
					<div key={i} style={{fontSize: size, lineHeight: 1.6, whiteSpace: 'nowrap', marginBottom: 8, WebkitTextStroke: '14px #141428', paintOrder: 'stroke fill'}}>
						{marked
							? line.split(/\[\[|\]\]/).map((x, j) => (j % 2 ? <span key={j} style={{background: accent, borderRadius: 34, padding: '0 24px', margin: '0 8px', WebkitTextStroke: '0px transparent'}}>{x}</span> : <React.Fragment key={j}>{x}</React.Fragment>))
							: rich(line)}
					</div>
				);
			})}
		</div>
	</AbsoluteFill>
);
