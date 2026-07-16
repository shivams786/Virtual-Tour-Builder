import { useEffect, useState } from "react";
import { Info, Link2, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CapturedView } from "@/components/viewer/PanoramaViewer";
import { Hotspot, HotspotInput, Scene } from "@/services/tourService";

interface HotspotEditorProps {
  scene: Scene | null;
  scenes: Scene[];
  selectedHotspot?: Hotspot | null;
  capturedView: CapturedView | null;
  onSave: (input: HotspotInput, hotspotId?: string) => Promise<void>;
  onDelete: (hotspotId: string) => Promise<void>;
  onClearSelection: () => void;
}

const emptyInput = (sceneId = ""): HotspotInput => ({
  scene: sceneId,
  kind: "information",
  label: "",
  yaw: 0,
  pitch: 0,
  target_scene: null,
  body: "",
});

export const HotspotEditor = ({
  scene,
  scenes,
  selectedHotspot,
  capturedView,
  onSave,
  onDelete,
  onClearSelection,
}: HotspotEditorProps) => {
  const [input, setInput] = useState<HotspotInput>(emptyInput(scene?.id));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (selectedHotspot) {
      setInput({
        scene: selectedHotspot.scene,
        kind: selectedHotspot.kind,
        label: selectedHotspot.label,
        yaw: selectedHotspot.yaw,
        pitch: selectedHotspot.pitch,
        target_scene: selectedHotspot.target_scene,
        body: selectedHotspot.body,
        sort_order: selectedHotspot.sort_order,
      });
    } else {
      setInput(emptyInput(scene?.id));
    }
  }, [selectedHotspot, scene?.id]);

  useEffect(() => {
    if (capturedView && !selectedHotspot) {
      setInput((current) => ({ ...current, yaw: capturedView.yaw, pitch: capturedView.pitch }));
    }
  }, [capturedView, selectedHotspot]);

  if (!scene) {
    return <div className="rounded-md border border-dashed p-4 text-sm text-slate-600">Choose a scene before adding hotspots.</div>;
  }

  const save = async () => {
    setSaving(true);
    try {
      await onSave({ ...input, scene: scene.id, target_scene: input.kind === "navigation" ? input.target_scene : null }, selectedHotspot?.id);
      setInput(emptyInput(scene.id));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 rounded-md border bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">{selectedHotspot ? "Edit hotspot" : "Add hotspot"}</h3>
          <p className="text-sm text-slate-600">Capture the camera view, then save the marker.</p>
        </div>
        {selectedHotspot && (
          <Button type="button" variant="ghost" onClick={onClearSelection}>
            <Plus className="mr-2 h-4 w-4" />
            New
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hotspot-kind">Type</Label>
          <Select value={input.kind} onValueChange={(value: HotspotInput["kind"]) => setInput((current) => ({ ...current, kind: value }))}>
            <SelectTrigger id="hotspot-kind">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="information">
                <span className="inline-flex items-center gap-2"><Info className="h-4 w-4" /> Information</span>
              </SelectItem>
              <SelectItem value="navigation">
                <span className="inline-flex items-center gap-2"><Link2 className="h-4 w-4" /> Navigation</span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="hotspot-label">Label</Label>
          <Input id="hotspot-label" value={input.label} onChange={(event) => setInput((current) => ({ ...current, label: event.target.value }))} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hotspot-yaw">Yaw</Label>
          <Input id="hotspot-yaw" type="number" step="0.1" value={input.yaw} onChange={(event) => setInput((current) => ({ ...current, yaw: Number(event.target.value) }))} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hotspot-pitch">Pitch</Label>
          <Input id="hotspot-pitch" type="number" step="0.1" value={input.pitch} onChange={(event) => setInput((current) => ({ ...current, pitch: Number(event.target.value) }))} />
        </div>
      </div>

      {input.kind === "navigation" ? (
        <div className="space-y-2">
          <Label htmlFor="target-scene">Target scene</Label>
          <Select value={input.target_scene || ""} onValueChange={(value) => setInput((current) => ({ ...current, target_scene: value }))}>
            <SelectTrigger id="target-scene">
              <SelectValue placeholder="Choose a destination scene" />
            </SelectTrigger>
            <SelectContent>
              {scenes.filter((item) => item.id !== scene.id).map((item) => (
                <SelectItem value={item.id} key={item.id}>{item.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="hotspot-body">Information</Label>
          <Textarea id="hotspot-body" value={input.body || ""} onChange={(event) => setInput((current) => ({ ...current, body: event.target.value }))} />
        </div>
      )}

      <div className="flex flex-wrap justify-between gap-2">
        {selectedHotspot ? (
          <Button type="button" variant="destructive" onClick={() => onDelete(selectedHotspot.id)}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
        ) : <span />}
        <Button type="button" onClick={save} disabled={saving || !input.label || (input.kind === "navigation" && !input.target_scene)}>
          <Save className="mr-2 h-4 w-4" />
          {saving ? "Saving..." : "Save hotspot"}
        </Button>
      </div>
    </div>
  );
};
