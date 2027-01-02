import { isAuthenticated } from "@/shared/auth/server";
import { getDishPhoto } from "./data/photos";
import { getPublicRecipePhoto, getRecipePhoto } from "./data/recipes";
import { isPublicToken } from "./domain/recipe-access";

function photoResponse(photo: { mimeType: string; data: Uint8Array<ArrayBuffer> } | null, cacheControl: string): Response {
  if (!photo) return new Response("Introuvable", { status: 404 });
  return new Response(photo.data, {
    headers: { "Content-Type": photo.mimeType, "Content-Length": String(photo.data.byteLength), "Cache-Control": cacheControl },
  });
}

// The URL carries the version (?v=…): safe to keep it for a long time.
const LONG_PRIVATE = "private, max-age=31536000, immutable";

export async function getDishPhotoResponse(_request: Request, context: { params: Promise<{ dishId: string }> }): Promise<Response> {
  if (!(await isAuthenticated())) return new Response("Non autorisé", { status: 401 });
  return photoResponse(await getDishPhoto((await context.params).dishId), LONG_PRIVATE);
}

export async function getRecipePhotoResponse(_request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!(await isAuthenticated())) return new Response("Non autorisé", { status: 401 });
  return photoResponse(await getRecipePhoto((await context.params).id), LONG_PRIVATE);
}

/** Public link: kept one hour only, so that turning the link off also takes the photo away. */
export async function getPublicRecipePhotoResponse(_request: Request, context: { params: Promise<{ token: string }> }): Promise<Response> {
  const { token } = await context.params;
  return photoResponse(isPublicToken(token) ? await getPublicRecipePhoto(token) : null, "private, max-age=3600");
}
