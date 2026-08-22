import { apiRequest, Paginated, queryString } from "@/api/client";

export type TourStatus = "draft" | "published";
export type TourVisibility = "public" | "unlisted";
export type HotspotKind = "navigation" | "information";

export interface Hotspot {
  id: string;
  scene: string;
  kind: HotspotKind;
  label: string;
  yaw: number;
  pitch: number;
  target_scene: string | null;
  target_scene_title?: string;
  body: string;
  sort_order: number;
}

export interface Scene {
  id: string;
  tour: string;
  title: string;
  description: string;
  panorama_url: string | null;
  order: number;
  initial_yaw: number;
  initial_pitch: number;
  initial_fov: number;
  location_lat: string | null;
  location_lng: string | null;
  formatted_address: string;
  hotspots: Hotspot[];
}

export interface Tour {
  id: string;
  organization: string | null;
  organization_name: string | null;
  owner_email: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  status: TourStatus;
  visibility: TourVisibility;
  cover_image_url: string | null;
  location_lat: string | null;
  location_lng: string | null;
  formatted_address: string;
  published_at: string | null;
  scene_count: number;
  can_edit: boolean;
  scenes: Scene[];
  created_at: string;
  updated_at: string;
}

export interface TourInput {
  title: string;
  description?: string;
  category?: string;
  visibility?: TourVisibility;
  location_lat?: string | null;
  location_lng?: string | null;
  formatted_address?: string;
}

export interface SceneInput {
  tour: string;
  title: string;
  description?: string;
  order?: number;
  initial_yaw?: number;
  initial_pitch?: number;
  initial_fov?: number;
  location_lat?: string | null;
  location_lng?: string | null;
  formatted_address?: string;
}

export interface HotspotInput {
  scene: string;
  kind: HotspotKind;
  label: string;
  yaw: number;
  pitch: number;
  target_scene?: string | null;
  body?: string;
  sort_order?: number;
}

export async function listTours(params: { search?: string; category?: string; mine?: boolean; status?: TourStatus } = {}) {
  return apiRequest<Paginated<Tour>>(`/tours/${queryString(params)}`, { auth: params.mine });
}

export async function fetchTours(): Promise<Tour[]> {
  const data = await listTours();
  return data.results;
}

export async function searchTours(search: string): Promise<Tour[]> {
  const data = await listTours({ search });
  return data.results;
}

export async function fetchTourById(id: string) {
  return apiRequest<Tour>(`/tours/${id}/`);
}

export async function listMyTours() {
  return apiRequest<Paginated<Tour>>("/tours/?mine=true", { auth: true });
}

export async function createTour(input: TourInput) {
  return apiRequest<Tour>("/tours/", {
    auth: true,
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateTour(id: string, input: Partial<TourInput>) {
  return apiRequest<Tour>(`/tours/${id}/`, {
    auth: true,
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteTour(id: string) {
  return apiRequest<void>(`/tours/${id}/`, { auth: true, method: "DELETE" });
}

export async function publishTour(id: string) {
  return apiRequest<Tour>(`/tours/${id}/publish/`, { auth: true, method: "POST", body: JSON.stringify({}) });
}

export async function unpublishTour(id: string) {
  return apiRequest<Tour>(`/tours/${id}/unpublish/`, { auth: true, method: "POST", body: JSON.stringify({}) });
}

export async function createScene(input: SceneInput) {
  return apiRequest<Scene>("/scenes/", {
    auth: true,
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateScene(id: string, input: Partial<SceneInput>) {
  return apiRequest<Scene>(`/scenes/${id}/`, {
    auth: true,
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteScene(id: string) {
  return apiRequest<void>(`/scenes/${id}/`, { auth: true, method: "DELETE" });
}

export async function uploadScenePanorama(sceneId: string, file: File) {
  const formData = new FormData();
  formData.append("panorama", file);
  return apiRequest<Scene>(`/scenes/${sceneId}/upload_panorama/`, {
    auth: true,
    method: "POST",
    body: formData,
  });
}

export async function createHotspot(input: HotspotInput) {
  return apiRequest<Hotspot>("/hotspots/", {
    auth: true,
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateHotspot(id: string, input: Partial<HotspotInput>) {
  return apiRequest<Hotspot>(`/hotspots/${id}/`, {
    auth: true,
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteHotspot(id: string) {
  return apiRequest<void>(`/hotspots/${id}/`, { auth: true, method: "DELETE" });
}

export async function reorderScenes(tourId: string, sceneIds: string[]) {
  return apiRequest<Tour>(`/tours/${tourId}/reorder_scenes/`, {
    auth: true,
    method: "POST",
    body: JSON.stringify({ scene_ids: sceneIds }),
  });
}
