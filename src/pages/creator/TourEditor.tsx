import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Camera, MapPin, Plus, Save, Trash2, Upload } from "lucide-react";
import Layout from "@/components/Layout";
import { HotspotEditor } from "@/components/creator/HotspotEditor";
import { LocationPicker, LocationValue } from "@/components/maps/LocationPicker";
import { CapturedView, CaptureButton, PanoramaViewer } from "@/components/viewer/PanoramaViewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Hotspot,
  HotspotInput,
  Scene,
  Tour,
  createHotspot,
  createScene,
  createTour,
  deleteHotspot,
  deleteScene,
  fetchTourById,
  publishTour,
  updateHotspot,
  updateScene,
  updateTour,
  uploadScenePanorama,
} from "@/services/tourService";

const emptyLocation: LocationValue = { location_lat: null, location_lng: null, formatted_address: "" };

const TourEditor = () => {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === "new";
  const [tour, setTour] = useState<Tour | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Real Estate");
  const [visibility, setVisibility] = useState<"public" | "unlisted">("public");
  const [location, setLocation] = useState<LocationValue>(emptyLocation);
  const [selectedSceneId, setSelectedSceneId] = useState("");
  const [newSceneTitle, setNewSceneTitle] = useState("");
  const [newSceneDescription, setNewSceneDescription] = useState("");
  const [capturedView, setCapturedView] = useState<CapturedView | null>(null);
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null);
  const [saving, setSaving] = useState(false);
  const captureRef = useRef<() => CapturedView | null>(() => null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const selectedScene = useMemo(() => tour?.scenes.find((scene) => scene.id === selectedSceneId) || tour?.scenes[0] || null, [tour, selectedSceneId]);

  const hydrate = useCallback((data: Tour) => {
    setTour(data);
    setTitle(data.title);
    setDescription(data.description || "");
    setCategory(data.category || "Real Estate");
    setVisibility(data.visibility);
    setLocation({
      location_lat: data.location_lat,
      location_lng: data.location_lng,
      formatted_address: data.formatted_address || "",
    });
    setSelectedSceneId((current) => current || data.scenes[0]?.id || "");
  }, []);

  const load = useCallback(async () => {
    if (isNew || !id) {
      return;
    }
    try {
      hydrate(await fetchTourById(id));
    } catch (error) {
      toast({
        title: "Tour could not load",
        description: error instanceof Error ? error.message : "Open the dashboard and try again.",
        variant: "destructive",
      });
      navigate("/dashboard");
    }
  }, [hydrate, id, isNew, navigate, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveTour = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!title.trim()) {
      toast({ title: "Tour title is required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = { title, description, category, visibility, ...location };
      const saved = isNew ? await createTour(payload) : await updateTour(tour!.id, payload);
      hydrate(saved);
      if (isNew) {
        navigate(`/dashboard/tours/${saved.id}/edit`, { replace: true });
      }
      toast({ title: "Tour saved" });
    } catch (error) {
      toast({
        title: "Tour could not be saved",
        description: error instanceof Error ? error.message : "Review the form and retry.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const refreshTour = async () => {
    if (!tour) {
      return;
    }
    hydrate(await fetchTourById(tour.id));
  };

  const addScene = async () => {
    if (!tour || !newSceneTitle.trim()) {
      return;
    }
    try {
      const scene = await createScene({
        tour: tour.id,
        title: newSceneTitle,
        description: newSceneDescription,
        order: tour.scenes.length,
        location_lat: location.location_lat,
        location_lng: location.location_lng,
        formatted_address: location.formatted_address,
      });
      setNewSceneTitle("");
      setNewSceneDescription("");
      await refreshTour();
      setSelectedSceneId(scene.id);
    } catch (error) {
      toast({
        title: "Scene could not be added",
        description: error instanceof Error ? error.message : "Check the scene details and retry.",
        variant: "destructive",
      });
    }
  };

  const uploadPanorama = async (file: File) => {
    if (!selectedScene) {
      return;
    }
    try {
      await uploadScenePanorama(selectedScene.id, file);
      await refreshTour();
      toast({ title: "Panorama uploaded", description: "The scene image passed validation." });
    } catch (error) {
      toast({
        title: "Upload rejected",
        description: error instanceof Error ? error.message : "Use a readable JPEG or WebP panorama close to 2:1.",
        variant: "destructive",
      });
    }
  };

  const saveInitialView = async () => {
    if (!selectedScene || !capturedView) {
      return;
    }
    await updateScene(selectedScene.id, {
      tour: selectedScene.tour,
      initial_yaw: capturedView.yaw,
      initial_pitch: capturedView.pitch,
      initial_fov: capturedView.fov,
    });
    await refreshTour();
    toast({ title: "Initial view saved" });
  };

  const removeScene = async (scene: Scene) => {
    if (!window.confirm(`Delete "${scene.title}"?`)) {
      return;
    }
    await deleteScene(scene.id);
    setSelectedSceneId("");
    await refreshTour();
  };

  const saveHotspot = async (input: HotspotInput, hotspotId?: string) => {
    try {
      if (hotspotId) {
        await updateHotspot(hotspotId, input);
      } else {
        await createHotspot(input);
      }
      setSelectedHotspot(null);
      await refreshTour();
      toast({ title: "Hotspot saved" });
    } catch (error) {
      toast({
        title: "Hotspot could not be saved",
        description: error instanceof Error ? error.message : "Check the hotspot type and target scene.",
        variant: "destructive",
      });
    }
  };

  const removeHotspot = async (hotspotId: string) => {
    await deleteHotspot(hotspotId);
    setSelectedHotspot(null);
    await refreshTour();
    toast({ title: "Hotspot deleted" });
  };

  const publish = async () => {
    if (!tour) {
      return;
    }
    try {
      hydrate(await publishTour(tour.id));
      toast({ title: "Tour published", description: "Public visitors can open it now." });
    } catch (error) {
      toast({
        title: "Tour is not ready to publish",
        description: error instanceof Error ? error.message : "Add a validated panorama scene first.",
        variant: "destructive",
      });
    }
  };

  return (
    <Layout>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="outline" asChild>
          <Link to="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Dashboard
          </Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          {tour && <Badge variant={tour.status === "published" ? "default" : "secondary"}>{tour.status}</Badge>}
          {tour && (
            <Button variant="outline" asChild>
              <Link to={`/tour/${tour.id}`}>Preview</Link>
            </Button>
          )}
          {tour && <Button onClick={() => void publish()}>Publish</Button>}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{isNew ? "Create tour" : "Tour settings"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={(event) => void saveTour(event)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="tour-title">Title</Label>
                  <Input id="tour-title" value={title} onChange={(event) => setTitle(event.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tour-description">Description</Label>
                  <Textarea id="tour-description" value={description} onChange={(event) => setDescription(event.target.value)} />
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                  <div className="space-y-2">
                    <Label htmlFor="tour-category">Category</Label>
                    <Input id="tour-category" value={category} onChange={(event) => setCategory(event.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tour-visibility">Visibility</Label>
                    <Select value={visibility} onValueChange={(value: "public" | "unlisted") => setVisibility(value)}>
                      <SelectTrigger id="tour-visibility">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">Public when published</SelectItem>
                        <SelectItem value="unlisted">Unlisted when published</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <LocationPicker value={location} onChange={setLocation} />
                <Button type="submit" disabled={saving} className="w-full">
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? "Saving..." : "Save tour"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {tour && (
            <Card>
              <CardHeader>
                <CardTitle>Scenes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {tour.scenes.length === 0 ? (
                    <p className="rounded-md border border-dashed p-3 text-sm text-slate-600">Add the first scene, then upload its panorama.</p>
                  ) : (
                    tour.scenes.map((scene, index) => (
                      <button
                        key={scene.id}
                        onClick={() => {
                          setSelectedSceneId(scene.id);
                          setSelectedHotspot(null);
                        }}
                        className={`block w-full rounded-md border p-3 text-left text-sm hover:border-tour-primary ${selectedScene?.id === scene.id ? "border-tour-primary bg-tour-light/30" : "bg-white"}`}
                      >
                        <span className="text-xs text-slate-500">Scene {index + 1}</span>
                        <span className="block font-medium">{scene.title}</span>
                        <span className="text-xs text-slate-500">{scene.panorama_url ? "Panorama uploaded" : "Needs panorama"}</span>
                      </button>
                    ))
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-scene-title">New scene title</Label>
                  <Input id="new-scene-title" value={newSceneTitle} onChange={(event) => setNewSceneTitle(event.target.value)} />
                  <Textarea value={newSceneDescription} onChange={(event) => setNewSceneDescription(event.target.value)} placeholder="Scene description" />
                  <Button type="button" variant="outline" className="w-full" onClick={() => void addScene()} disabled={!newSceneTitle.trim()}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add scene
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </aside>

        <section className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>{selectedScene?.title || "Scene workspace"}</CardTitle>
                {selectedScene && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/webp"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) {
                          void uploadPanorama(file);
                        }
                      }}
                    />
                    <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload panorama
                    </Button>
                    <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => void removeScene(selectedScene)}>
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete scene
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <PanoramaViewer
                scene={selectedScene}
                scenes={tour?.scenes || []}
                onNavigate={(sceneId) => setSelectedSceneId(sceneId)}
                onHotspotSelect={setSelectedHotspot}
                onCaptureReady={(capture) => {
                  captureRef.current = capture;
                }}
                heightClassName="h-[520px]"
              />
              {selectedScene && (
                <div className="flex flex-wrap items-center gap-2">
                  <CaptureButton
                    onCapture={() => {
                      const captured = captureRef.current?.() || null;
                      setCapturedView(captured);
                      if (captured) {
                        toast({ title: "View captured", description: `Yaw ${captured.yaw}, pitch ${captured.pitch}` });
                      }
                    }}
                  />
                  <Button type="button" variant="outline" disabled={!capturedView} onClick={() => void saveInitialView()}>
                    <Camera className="mr-2 h-4 w-4" />
                    Save as initial view
                  </Button>
                  {capturedView && <span className="text-sm text-slate-600">Yaw {capturedView.yaw}, pitch {capturedView.pitch}, fov {capturedView.fov}</span>}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
            <Card>
              <CardHeader>
                <CardTitle>Scene hotspots</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {!selectedScene || selectedScene.hotspots.length === 0 ? (
                  <p className="rounded-md border border-dashed p-4 text-sm text-slate-600">Capture the viewer angle and save the first hotspot for this scene.</p>
                ) : (
                  selectedScene.hotspots.map((hotspot) => (
                    <button
                      key={hotspot.id}
                      className={`block w-full rounded-md border p-3 text-left text-sm hover:border-tour-primary ${selectedHotspot?.id === hotspot.id ? "border-tour-primary bg-tour-light/30" : ""}`}
                      onClick={() => setSelectedHotspot(hotspot)}
                    >
                      <span className="font-medium">{hotspot.label}</span>
                      <span className="ml-2 text-xs text-slate-500">{hotspot.kind}</span>
                      <span className="block text-xs text-slate-500">Yaw {hotspot.yaw}, pitch {hotspot.pitch}</span>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>

            <HotspotEditor
              scene={selectedScene}
              scenes={tour?.scenes || []}
              selectedHotspot={selectedHotspot}
              capturedView={capturedView}
              onSave={saveHotspot}
              onDelete={removeHotspot}
              onClearSelection={() => setSelectedHotspot(null)}
            />
          </div>

          {tour && (
            <Card>
              <CardContent className="flex flex-wrap items-center gap-2 p-4 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-tour-primary" />
                {tour.formatted_address || "No formatted address saved yet."}
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default TourEditor;
