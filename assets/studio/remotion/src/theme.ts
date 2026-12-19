import {loadFont as loadInter} from '@remotion/google-fonts/InterTight';
import {loadFont as loadThai} from '@remotion/google-fonts/NotoSansThai';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';

const inter = loadInter('normal', {weights: ['500', '600', '700', '800', '900'], subsets: ['latin']}).fontFamily;
loadInter('italic', {weights: ['700', '800'], subsets: ['latin']});
const thai = loadThai('normal', {weights: ['400', '500', '600', '700', '800', '900'], subsets: ['thai', 'latin']}).fontFamily;
const mono = loadMono('normal', {weights: ['400', '500', '700'], subsets: ['latin']}).fontFamily;

/** ฟอนต์บนคลิป: Inter Tight + Noto Sans Thai + JetBrains Mono */
export const F = {
	sans: `"${inter}", "${thai}", sans-serif`, // Latin first, Thai falls through to Noto Sans Thai
	thai: `"${thai}", sans-serif`,
	mono: `"${mono}", "${thai}", monospace`,
};

/** สีพื้นฐานของคลิป */
export const C = {
	paper: '#F3F1EC',
	paper2: '#E8E5DE',
	paper3: '#DCD8CF',
	card: '#FBFAF7',
	ink: '#121212',
	ink2: '#2B2A28',
	grey: '#8E8B85',
	grey2: '#B9B5AD',
	line: 'rgba(18,18,18,0.12)',
	orange: '#FF5A1F',
	orangeDeep: '#E2430C',
	orangeSoft: '#FFB08E',
	night: '#0D0C0B',
	night2: '#1A1815',
	amber: '#D99A3E',
	cream: '#F6EBD9',
	green: '#1FA35B',
	white: '#FFFFFF',
	screen: '#1E1E1E',
};
