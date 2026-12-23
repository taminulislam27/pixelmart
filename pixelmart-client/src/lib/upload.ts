/** Upload a public image (profile photo, thumbnail) to imgbb and return its URL. */
export async function uploadImage(file: File): Promise<string> {
  const key = process.env.NEXT_PUBLIC_IMGBB_KEY;
  if (!key) throw new Error("Image upload is not configured");
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, { method: "POST", body: form });
  const json = await res.json();
  if (!json?.success) throw new Error("Image upload failed");
  return json.data.url as string;
}
