declare module "pannellum";
declare module "pannellum/build/pannellum.css";

declare global {
  interface Window {
    pannellum: {
      viewer(element: HTMLElement | string, options: PannellumViewerOptions): PannellumViewer;
    };
  }
}

export interface PannellumViewerOptions {
  type: "equirectangular";
  panorama: string;
  autoLoad?: boolean;
  yaw?: number;
  pitch?: number;
  hfov?: number;
  minHfov?: number;
  maxHfov?: number;
  showZoomCtrl?: boolean;
  showFullscreenCtrl?: boolean;
  compass?: boolean;
  hotSpots?: Array<Record<string, unknown>>;
}

export interface PannellumViewer {
  destroy(): void;
  getYaw(): number;
  getPitch(): number;
  getHfov(): number;
  addHotSpot(config: Record<string, unknown>): void;
}
