import React from 'react';
import { Composition } from 'remotion';
import { TopMidiaVideo, defaultVideoProps } from './TopMidiaVideo';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TopMidiaVideo"
        component={TopMidiaVideo}
        durationInFrames={450}
        fps={30}
        width={1080}
        height={1080}
        defaultProps={defaultVideoProps}
        calculateMetadata={({ props }) => {
          const fps = 30;
          const duration = Number(props.duration) || 15;
          const format = props.format || '1:1';

          let width = 1080;
          let height = 1080;
          if (format === '9:16') {
            width = 1080;
            height = 1920;
          } else if (format === '4:5') {
            width = 1080;
            height = 1350;
          } else if (format === '16:9') {
            width = 1920;
            height = 1080;
          }

          return {
            fps,
            durationInFrames: Math.round(duration * fps),
            width,
            height,
            props,
          };
        }}
      />
    </>
  );
};
