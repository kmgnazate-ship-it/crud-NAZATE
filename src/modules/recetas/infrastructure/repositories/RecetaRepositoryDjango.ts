import { apiFetch, resolverUrlFoto } from "../../../../core/api/apiClient";
import type { Receta } from "../../domain/entities/Receta";
import type { RecetaRepository } from "../../domain/ports/RecetaRepository";

function mapearDesdeApi(item: any): Receta {
  return {
    id: String(item.id),
    nombre: item.nombre ?? "",
    ingredientes: item.ingredientes ?? "",
    categoria: item.categoria ?? "",
    tiempo: item.tiempo ?? "",
    coordenada: item.coordenada ?? { latitud: 0, longitud: 0 },
    foto: resolverUrlFoto(item.foto),
  };
}

async function subirFotoSiExiste(recetaId: string, fotoLocalUri?: string): Promise<void> {
  if (!fotoLocalUri || fotoLocalUri.startsWith("http")) return;

  const nombreArchivo = fotoLocalUri.split("/").pop() || "receta.jpg";
  const esPng = nombreArchivo.toLowerCase().endsWith(".png");

  const formData = new FormData();
  formData.append("foto", {
    uri: fotoLocalUri,
    name: nombreArchivo,
    type: esPng ? "image/png" : "image/jpeg",
  } as any);

  const res = await apiFetch(`/api/recetas/${recetaId}/foto/`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || err.foto?.[0] || "La receta se guardó, pero falló la subida de la foto");
  }
}

export class RecetaRepositoryDjango implements RecetaRepository {
  async obtenerTodas(): Promise<Receta[]> {
    const res = await apiFetch("/api/recetas/");
    if (res.status === 401) throw new Error("SESION_EXPIRADA");
    if (!res.ok) throw new Error("No se pudieron obtener las recetas del servidor");

    const data = await res.json();
    const lista = Array.isArray(data) ? data : data.results ?? [];
    return lista.map(mapearDesdeApi);
  }

  async obtenerPorId(id: string): Promise<Receta | null> {
    const res = await apiFetch(`/api/recetas/${id}/`);
    if (res.status === 404) return null;
    if (res.status === 401) throw new Error("SESION_EXPIRADA");
    if (!res.ok) throw new Error("No se pudo obtener la receta");

    return mapearDesdeApi(await res.json());
  }

  async guardar(receta: Receta): Promise<void> {
    const res = await apiFetch("/api/recetas/", {
      method: "POST",
      body: JSON.stringify({
        id: receta.id,
        nombre: receta.nombre,
        ingredientes: receta.ingredientes,
        categoria: receta.categoria,
        tiempo: receta.tiempo,
        coordenada: receta.coordenada ?? { latitud: 0, longitud: 0 },
      }),
    });

    if (res.status === 401) throw new Error("SESION_EXPIRADA");
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || JSON.stringify(err) || "Error al guardar la receta");
    }

    await subirFotoSiExiste(receta.id, receta.fotoLocalUri);
  }

  async actualizar(receta: Receta): Promise<void> {
    const payload: any = {
      nombre: receta.nombre,
      ingredientes: receta.ingredientes,
      categoria: receta.categoria,
      tiempo: receta.tiempo,
    };
    if (receta.coordenada) {
      payload.coordenada = receta.coordenada;
    }

    const res = await apiFetch(`/api/recetas/${receta.id}/`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    if (res.status === 401) throw new Error("SESION_EXPIRADA");
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Error al actualizar la receta");
    }

    await subirFotoSiExiste(receta.id, receta.fotoLocalUri);
  }

  async eliminar(id: string): Promise<void> {
    const res = await apiFetch(`/api/recetas/${id}/`, {
      method: "DELETE",
    });

    if (res.status === 401) throw new Error("SESION_EXPIRADA");
    if (!res.ok && res.status !== 204) {
      throw new Error("No se pudo eliminar la receta");
    }
  }
}
