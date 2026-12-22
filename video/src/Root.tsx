import React from "react";
import { Composition } from "remotion";
import { PulseGridDemo, TOTAL_FRAMES, FPS } from "./PulseGridDemo";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="PulseGridDemo"
      component={PulseGridDemo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={1920}
      height={1080}
    />
  );
};
