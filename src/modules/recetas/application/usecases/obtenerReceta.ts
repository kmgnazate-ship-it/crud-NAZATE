import type { Receta } from "../../domain/entities/Receta";
import type { RecetaRepository } from "../../domain/ports/RecetaRepository";

export async function obtenerReceta(
  repo: RecetaRepository,
  id: string,
): Promise<Receta | null> {
  return repo.obtenerPorId(id);
}