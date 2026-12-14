import type { Coordenada, Receta } from "../../domain/entities/Receta";
import type { RecetaRepository } from "../../domain/ports/RecetaRepository";
import {
  validarReceta,
  type DatosRecetaInput,
  type ErroresReceta,
} from "../../domain/rules/validarReceta";

export type ResultadoCrearReceta =
  | { ok: true; receta: Receta }
  | { ok: false; errores: ErroresReceta };

function generarUUIDv4(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export type DatosCrearReceta = DatosRecetaInput & {
  coordenada?: Coordenada;
  fotoLocalUri?: string;
};

export async function crearReceta(
  repo: RecetaRepository,
  datos: DatosCrearReceta,
  generarId: () => string = generarUUIDv4
): Promise<ResultadoCrearReceta> {
  const { valido, errores, limpio } = validarReceta(datos);
  if (!valido) {
    return { ok: false, errores };
  }

  const receta: Receta = {
    id: generarId(),
    ...limpio,
    coordenada: datos.coordenada ?? { latitud: 0, longitud: 0 },
    fotoLocalUri: datos.fotoLocalUri,
  };

  await repo.guardar(receta);
  return { ok: true, receta };
}
