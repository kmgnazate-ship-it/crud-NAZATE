import type { Coordenada, Receta } from "../../domain/entities/Receta";
import type { RecetaRepository } from "../../domain/ports/RecetaRepository";
import {
  validarReceta,
  type DatosRecetaInput,
  type ErroresReceta,
} from "../../domain/rules/validarReceta";

export type ResultadoActualizarReceta =
  | { ok: true; receta: Receta }
  | { ok: false; errores: ErroresReceta };

export type DatosActualizarReceta = DatosRecetaInput & {
  coordenada?: Coordenada;
  fotoLocalUri?: string;
};

export async function actualizarReceta(
  repo: RecetaRepository,
  id: string,
  datos: DatosActualizarReceta
): Promise<ResultadoActualizarReceta> {
  const { valido, errores, limpio } = validarReceta(datos);
  if (!valido) {
    return { ok: false, errores };
  }

  const receta: Receta = {
    id,
    ...limpio,
    coordenada: datos.coordenada,
    fotoLocalUri: datos.fotoLocalUri,
  };

  await repo.actualizar(receta);
  return { ok: true, receta };
}
