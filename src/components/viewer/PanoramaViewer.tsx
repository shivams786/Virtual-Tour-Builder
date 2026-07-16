import { useEffect, useRef, useState } from "react";
import "pannellum";
import "pannellum/build/pannellum.css";
import { AlertTriangle, Camera, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Hotspot, Scene } from "@/services/tourService";
import { PannellumViewer } from "@/types/pannellum";

export interface CapturedView {
  yaw: number;
  pitch: number;
  fov: number;
}

interface PanoramaViewerProps {
  scene: Scene | null;
  scenes?: Scene[];
  activeHotspotId?: string | null;
  onNavigate?: (sceneId: string) => void;
  onHotspotSelect?: (hotspot: Hotspot) => void;
  onCaptureReady?: (capture: () => CapturedView | null) => void;
  heightClassName?: string;
}

const formatAngle = (value: number) => Math.round(value * 10) / 10;

export const PanoramaViewer = ({
  scene,
  onNavigate,
  onHotspotSelect,
  onCaptureReady,
  heightClassName = "h-[460px]",
}: PanoramaViewerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<PannellumViewer | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!scene || !scene.panorama_url || !containerRef.current) {
      return;
    }

    setError("");
    containerRef.current.innerHTML = "";

    try {
      const viewer = window.pannellum.viewer(containerRef.current, {
        type: "equirectangular",
        panorama: scene.panorama_url,
        autoLoad: true,
        yaw: scene.initial_yaw,
        pitch: scene.initial_pitch,
        hfov: scene.initial_fov,
        minHfov: 35,
        maxHfov: 115,
        showZoomCtrl: true,
        showFullscreenCtrl: true,
        compass: false,
        hotSpots: scene.hotspots.map((hotspot) => ({
          id: hotspot.id,
          pitch: hotspot.pitch,
          yaw: hotspot.yaw,
          type: "info",
          text: hotspot.kind === "navigation" ? `${hotspot.label} -> ${hotspot.target_scene_title || "scene"}` : hotspot.label,
          clickHandlerFunc: () => {
            onHotspotSelect?.(hotspot);
            if (hotspot.kind === "navigation" && hotspot.target_scene) {
              onNavigate?.(hotspot.target_scene);
            }
          },
        })),
      });

      viewerRef.current = viewer;
      onCaptureReady?.(() => ({
        yaw: formatAngle(viewer.getYaw()),
        pitch: formatAngle(viewer.getPitch()),
        fov: formatAngle(viewer.getHfov()),
      }));
    } catch {
      setError("This panorama could not be opened. Try replacing the scene image with a readable JPEG or WebP panorama.");
    }

    return () => {
      viewerRef.current?.destroy();
      viewerRef.current = null;
    };
  }, [onCaptureReady, onHotspotSelect, onNavigate, scene]);

  if (!scene) {
    return (
      <div className={`${heightClassName} flex items-center justify-center rounded-md border border-dashed border-slate-300 bg-white text-sm text-slate-600`}>
        Select a scene to open the 360-degree viewer.
      </div>
    );
  }

  if (!scene.panorama_url) {
    return (
      <div className={`${heightClassName} flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600`}>
        <Camera className="h-8 w-8 text-tour-primary" />
        Upload a JPEG or WebP equirectangular panorama for {scene.title}.
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-md border bg-slate-950">
      <div ref={containerRef} className={`${heightClassName} w-full`} />
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/95 p-6 text-center text-sm text-slate-700">
          <div className="max-w-sm space-y-3">
            <AlertTriangle className="mx-auto h-8 w-8 text-destructive" />
            <p>{error}</p>
          </div>
        </div>
      )}
      <div className="absolute bottom-3 right-3 rounded bg-black/55 px-2 py-1 text-xs text-white">
        <Maximize2 className="mr-1 inline h-3 w-3" />
        Drag, zoom, or enter fullscreen
      </div>
    </div>
  );
};

export const CaptureButton = ({ onCapture }: { onCapture: () => void }) => (
  <Button type="button" variant="outline" onClick={onCapture}>
    <Camera className="mr-2 h-4 w-4" />
    Capture current view
  </Button>
);
