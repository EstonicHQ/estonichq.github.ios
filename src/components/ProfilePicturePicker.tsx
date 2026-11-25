import { useEffect, useRef, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { avatarInitial } from '@/lib/signup-rules';

export function ProfilePicturePicker({ username, picture, onChange }: {
  username: string; picture: Blob | null; onChange: (picture: Blob | null) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState('');
  const [source, setSource] = useState('');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!picture) { setPreview(''); return; }
    const url = URL.createObjectURL(picture);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);
  useEffect(() => () => { if (source) URL.revokeObjectURL(source); }, [source]);

  async function saveCrop() {
    if (!area) return;
    setBusy(true);
    try {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not crop this picture.');
      ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, 512, 512);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
        (value) => value ? resolve(value) : reject(new Error('Could not save this picture.')), 'image/webp', 0.9,
      ));
      onChange(blob); setSource('');
    } catch { setError('Could not crop this picture. Try another file.'); }
    finally { setBusy(false); }
  }
  return <div className="flex flex-col items-center gap-2">
    <Button type="button" variant="secondary" className="relative h-24 w-24 rounded-full p-0 text-3xl" aria-label="Choose profile picture" onClick={() => fileInput.current?.click()}>
      {preview ? <img src={preview} alt="Your profile picture" className="h-full w-full rounded-full object-cover" /> : avatarInitial(username)}
      <span className="absolute bottom-0 right-0 rounded-full border border-border bg-background p-1.5 text-foreground"><Camera className="size-4" /></span>
    </Button>
    <input ref={fileInput} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
      const file = event.target.files?.[0]; event.target.value = '';
      if (!file) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        setError('Choose a JPG, PNG or WebP picture under 5 MB.'); return;
      }
      setError(null); setCrop({ x: 0, y: 0 }); setZoom(1); setArea(null); setSource(URL.createObjectURL(file));
    }} />
    {picture ? <Button type="button" variant="link" size="sm" onClick={() => onChange(null)}>Remove picture</Button> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    <Dialog open={Boolean(source)} onOpenChange={(open) => { if (!open) setSource(''); }}>
      <DialogContent className="max-w-sm">
        <DialogTitle>Crop profile picture</DialogTitle>
        <DialogDescription>Profile picture</DialogDescription>
        <div className="relative aspect-square overflow-hidden bg-muted">
          {source ? <Cropper image={source} crop={crop} zoom={zoom} aspect={1} cropShape="round" onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setArea(pixels)} /> : null}
        </div>
        <Label htmlFor="picture-zoom">Zoom</Label>
        <input id="picture-zoom" type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-primary" />
        <Button type="button" onClick={saveCrop} disabled={!area || busy}>{busy ? 'Saving…' : 'Use picture'}</Button>
      </DialogContent>
    </Dialog>
  </div>;
}