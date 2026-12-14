import type { Receta } from "../../domain/entities/Receta";
import type { RecetaRepository } from "../../domain/ports/RecetaRepository";

export async function listarRecetas(repo: RecetaRepository): Promise<Receta[]> {
  return repo.obtenerTodas();
}