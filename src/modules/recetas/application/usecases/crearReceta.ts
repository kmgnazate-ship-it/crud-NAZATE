import type { Coordenada, Receta } from "../../domain/entities/Receta";
import type { RecetaRepository } from "../../domain/ports/RecetaRepository";
import { validarReceta, type ErroresReceta } from "../../domain/rules/validarReceta";

export interface DatosRecetaInput {
  nombre: string;
  categoria: string;
  tiempo: string;
  ingredientes: string;
  coordenada?: Coordenada;
  fotoLocalUri?: string;
}

function generarUuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export async function crearReceta(
  repo: RecetaRepository,
  datos: DatosRecetaInput
): Promise<{ ok: true; receta: Receta } | { ok: false; errores: ErroresReceta }> {
  const validacion = validarReceta(datos);
  if (!validacion.valido) {
    return { ok: false, errores: validacion.errores };
  }

  const receta: Receta = {
    id: generarUuid(),
    ...validacion.limpio,
    coordenada: datos.coordenada ?? { latitud: 0, longitud: 0 },
    fotoLocalUri: datos.fotoLocalUri,
  };

  await repo.guardar(receta);
  return { ok: true, receta };
}