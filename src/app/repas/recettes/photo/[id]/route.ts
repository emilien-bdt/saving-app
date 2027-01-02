import { getRecipePhotoResponse } from "@/modules/repas/photo-route";

/** GET /repas/recettes/photo/<recipeId>?v=<version> (private, cached once per version). */
export const GET = getRecipePhotoResponse;
