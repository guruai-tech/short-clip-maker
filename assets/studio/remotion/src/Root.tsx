import React from 'react';
import {Composition} from 'remotion';
import clips from './data/clips.json';
import timelines from './data/timelines.json';
import cover from './data/cover.json';
import {Cover} from './Cover';
import {Frame, Timeline} from './frame';
import {SceneView} from './Kit';

const Clip: React.FC<{id: string}> = ({id}) => {
	const clip: any = (clips as any)[id];
	const tl = (timelines as any)[id] as Timeline;
	return (
		<Frame
			tl={tl}
			theme={clip.theme}
			title={clip.title}
			mascot={clip.channel.mascot}
			render={(sid, p) => {
				const i = clip.scenes.findIndex((s: any) => s.id === sid);
				const sc = clip.scenes[i];
				return <SceneView p={{...p, accent: clip.theme.accent, channel: clip.channel}} kind={sc.kind} data={sc.data} hook={i === 0} />;
			}}
		/>
	);
};

export const Root: React.FC = () => (
	<>
		{'image' in cover && <Composition id="cover" component={Cover} defaultProps={cover as any} durationInFrames={1} fps={30} width={1080} height={1920} />}
		{Object.entries(timelines as Record<string, {frames: number; fps: number}>)
			.filter(([id]) => id in (clips as object))
			.map(([id, tl]) => (
				<Composition key={id} id={id} component={Clip} defaultProps={{id}} durationInFrames={tl.frames} fps={tl.fps} width={1080} height={1920} />
			))}
	</>
);
