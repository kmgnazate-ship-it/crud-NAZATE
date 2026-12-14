import type { RecetaRepository } from "../../domain/ports/RecetaRepository";

export async function eliminarReceta(
  repo: RecetaRepository,
  id: string,
): Promise<void> {
  await repo.eliminar(id);
}