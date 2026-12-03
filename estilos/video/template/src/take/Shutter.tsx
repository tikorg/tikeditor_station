import { CameraMotionBlur } from "@remotion/motion-blur";

/* Real shutter blur for everything inside: each frame is `samples` renders
   spread over the open shutter and averaged. Children must read the time
   with useCurrentFrame() themselves (a frame passed in as a prop from
   outside would be the same in every sample). 180° = film look; lower it
   for moves that must stay readable. */
export const Shutter: React.FC<{ angle?: number; samples?: number; children: React.ReactNode }> = ({ angle = 180, samples = 10, children }) => {
  if (samples <= 1 || angle <= 0) return <>{children}</>;
  return (
    <CameraMotionBlur shutterAngle={angle} samples={samples}>
      {children}
    </CameraMotionBlur>
  );
};
