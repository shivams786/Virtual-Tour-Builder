import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PanoramaViewer } from "@/components/viewer/PanoramaViewer";
import { Scene } from "@/services/tourService";

vi.mock("pannellum", () => {
  window.pannellum = {
    viewer: vi.fn(() => ({
      destroy: vi.fn(),
      getYaw: () => 10,
      getPitch: () => 2,
      getHfov: () => 90,
    })),
  };
  return {};
});

vi.mock("pannellum/build/pannellum.css", () => ({}));

const scene: Scene = {
  id: "scene-1",
  tour: "tour-1",
  title: "Gallery",
  description: "",
  panorama_url: null,
  order: 0,
  initial_yaw: 0,
  initial_pitch: 0,
  initial_fov: 90,
  location_lat: null,
  location_lng: null,
  formatted_address: "",
  hotspots: [],
};

describe("PanoramaViewer", () => {
  it("shows upload guidance when a scene has no panorama", () => {
    render(<PanoramaViewer scene={scene} />);
    expect(screen.getByText(/Upload a JPEG or WebP equirectangular panorama/)).toBeInTheDocument();
  });
});
