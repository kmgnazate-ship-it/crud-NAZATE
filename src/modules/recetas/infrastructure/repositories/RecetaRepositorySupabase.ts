import { supabase } from "../../../../core/supabase/supabaseClient";
import type { Receta } from "../../domain/entities/Receta";
import type { RecetaRepository } from "../../domain/ports/RecetaRepository";

function mapearFilaAReceta(row: any): Receta {
  return {
    id: String(row.id),
    nombre: row.nombre ?? "",
    ingredientes: row.ingredientes ?? "",
    categoria: row.categoria ?? "",
    tiempo: row.tiempo ?? "",
    coordenada: {
      latitud: Number(row.latitud ?? 0),
      longitud: Number(row.longitud ?? 0),
    },
    foto: row.foto ?? undefined,
  };
}

export class RecetaRepositorySupabase implements RecetaRepository {
  async guardar(receta: Receta): Promise<void> {
    const { error } = await supabase.from("recetas").insert({
      id: receta.id,
      nombre: receta.nombre,
      ingredientes: receta.ingredientes,
      categoria: receta.categoria,
      tiempo: receta.tiempo,
      latitud: receta.coordenada?.latitud ?? 0,
      longitud: receta.coordenada?.longitud ?? 0,
      foto: receta.fotoLocalUri ?? receta.foto ?? null,
    });
    if (error) throw new Error(error.message);
  }

  async obtenerTodas(): Promise<Receta[]> {
    const { data, error } = await supabase
      .from("recetas")
      .select("*")
      .order("nombre", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapearFilaAReceta);
  }

  async obtenerPorId(id: string): Promise<Receta | null> {
    const { data, error } = await supabase
      .from("recetas")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapearFilaAReceta(data) : null;
  }

  async actualizar(receta: Receta): Promise<void> {
    const { error } = await supabase
      .from("recetas")
      .update({
        nombre: receta.nombre,
        ingredientes: receta.ingredientes,
        categoria: receta.categoria,
        tiempo: receta.tiempo,
        latitud: receta.coordenada?.latitud ?? 0,
        longitud: receta.coordenada?.longitud ?? 0,
        foto: receta.fotoLocalUri ?? receta.foto ?? null,
      })
      .eq("id", receta.id);
    if (error) throw new Error(error.message);
  }

  async eliminar(id: string): Promise<void> {
    const { error } = await supabase.from("recetas").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }
}
