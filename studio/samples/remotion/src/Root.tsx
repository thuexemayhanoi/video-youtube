import React from 'react';
import {Composition} from 'remotion';
import {ComicHistory} from './ComicHistory';
export const Root: React.FC = () => (
  <Composition id="ComicHistory" component={ComicHistory} durationInFrames={900} fps={30} width={1920} height={1080} />
);
