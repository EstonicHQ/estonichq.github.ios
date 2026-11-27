// Holds the cropped picture in this browser until the email link signs the user in.
const key = (email: string) => `estonic:pending-avatar:${email.trim().toLowerCase()}`;

export async function savePendingAvatar(email: string, picture: Blob): Promise<void> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(picture);
  });
  try { localStorage.setItem(key(email), dataUrl); } catch { /* storage full: picture is optional */ }
}

export async function readPendingAvatar(email: string): Promise<Blob | null> {
  const dataUrl = localStorage.getItem(key(email));
  if (!dataUrl) return null;
  return (await fetch(dataUrl)).blob();
}

export function clearPendingAvatar(email: string): void {
  localStorage.removeItem(key(email));
}
