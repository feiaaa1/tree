import React, { useEffect, useRef, useState } from 'react';
import * as mpHands from '@mediapipe/hands';
import { GestureState, HandControllerProps } from '../types';

const HandController: React.FC<HandControllerProps> = ({ setGestureState, currentGesture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Refs for animation loop management
  const requestRef = useRef<number>(0);
  const handsRef = useRef<any>(null); // Use any to avoid strict type issues with the dynamic import
  const processingRef = useRef<boolean>(false);

  useEffect(() => {
    // 1. Initialize MediaPipe Hands
    // Robustly resolve the Hands class from the imported module or fallback
    const HandsClass = (mpHands as any).Hands || (mpHands as any).default?.Hands || (window as any).Hands;

    if (!HandsClass) {
        console.error("MediaPipe Hands class not found in export:", mpHands);
        setError("AI Library Load Failed");
        return;
    }

    const hands = new HandsClass({
      locateFile: (file: string) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      },
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    hands.onResults(onResults);
    handsRef.current = hands;

    // 2. Initialize Camera manually (replaces @mediapipe/camera_utils)
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { 
            width: { ideal: 320 }, 
            height: { ideal: 240 }, 
            facingMode: 'user' 
          }
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // Wait for video to be ready before starting the loop
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play();
            setCameraActive(true);
            requestRef.current = requestAnimationFrame(processVideo);
          };
        }
      } catch (err) {
         console.error("Camera error:", err);
         setError("Camera access denied");
      }
    };

    startCamera();

    return () => {
      // Cleanup
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      if (handsRef.current) handsRef.current.close();
      
      // Stop all video tracks
      if (videoRef.current && videoRef.current.srcObject) {
         const stream = videoRef.current.srcObject as MediaStream;
         stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const processVideo = async () => {
    if (
      videoRef.current && 
      handsRef.current && 
      videoRef.current.readyState >= 2 // HAVE_CURRENT_DATA
    ) {
      // Prevent overlapping calls if inference is slow
      if (!processingRef.current) {
        processingRef.current = true;
        try {
          await handsRef.current.send({ image: videoRef.current });
        } catch (e) {
          console.error("MediaPipe error:", e);
        } finally {
          processingRef.current = false;
        }
      }
    }
    // Continue loop
    requestRef.current = requestAnimationFrame(processVideo);
  };

  const onResults = (results: any) => {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      setGestureState(GestureState.IDLE);
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    
    // Count extended fingers
    // Heuristic: Tip Y < PIP Y (for fingers).
    // Note: Coordinates are normalized [0,1], (0,0) is top-left.
    let fingersExtended = 0;

    // Index (8 vs 6), Middle (12 vs 10), Ring (16 vs 14), Pinky (20 vs 18)
    if (landmarks[8].y < landmarks[6].y) fingersExtended++;
    if (landmarks[12].y < landmarks[10].y) fingersExtended++;
    if (landmarks[16].y < landmarks[14].y) fingersExtended++;
    if (landmarks[20].y < landmarks[18].y) fingersExtended++;

    // Thumb (4 vs 3). Simple Y check usually works for open palm facing camera
    if (landmarks[4].y < landmarks[3].y) fingersExtended++;

    // Thresholds
    if (fingersExtended >= 4) {
      setGestureState(GestureState.EXPLODE);
    } else if (fingersExtended <= 1) {
      setGestureState(GestureState.ASSEMBLE);
    } else {
      setGestureState(GestureState.IDLE);
    }
  };

  return (
    <div className="absolute top-4 right-4 z-50 flex flex-col items-end pointer-events-none">
      <div className="bg-black/80 backdrop-blur-md p-2 rounded-lg border border-white/10 shadow-2xl overflow-hidden mb-2">
         {/* Hidden video element for processing, visible for feedback if needed */}
        <video
          ref={videoRef}
          className={`w-32 h-24 object-cover transform -scale-x-100 rounded opacity-60 ${cameraActive ? 'block' : 'hidden'}`}
          playsInline
          muted
        />
        {!cameraActive && !error && <div className="text-white text-xs w-32 h-24 flex items-center justify-center">Loading AI...</div>}
        {error && <div className="text-red-400 text-xs w-32 h-24 flex items-center justify-center p-2 text-center">{error}</div>}
      </div>
      
      <div className="flex flex-col gap-2 items-end">
        <div className={`px-4 py-2 rounded-full font-bold text-sm tracking-wider shadow-lg transition-all duration-300 ${
          currentGesture === GestureState.EXPLODE ? 'bg-red-500 text-white scale-110' : 
          currentGesture === GestureState.ASSEMBLE ? 'bg-green-500 text-white scale-110' : 
          'bg-gray-800 text-gray-400'
        }`}>
          {currentGesture === GestureState.IDLE && '🖐️ IDLE'}
          {currentGesture === GestureState.EXPLODE && '💥 EXPLODE'}
          {currentGesture === GestureState.ASSEMBLE && '🎁 ASSEMBLE'}
        </div>
      </div>
    </div>
  );
};

export default HandController;