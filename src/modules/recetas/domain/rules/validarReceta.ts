export interface DatosRecetaInput {
  nombre: string;
  ingredientes: string;
  categoria: string;
  tiempo: string;
}

export interface ErroresReceta {
  nombre?: string;
  ingredientes?: string;
  categoria?: string;
  tiempo?: string;
}

export function validarReceta(datos: DatosRecetaInput): {
  valido: boolean;
  errores: ErroresReceta;
  limpio: DatosRecetaInput;
} {
  const limpio: DatosRecetaInput = {
    nombre: datos.nombre.trim(),
    ingredientes: datos.ingredientes.trim(),
    categoria: datos.categoria.trim(),
    tiempo: datos.tiempo.trim(),
  };

  const errores: ErroresReceta = {};

  if (limpio.nombre.length < 3) {
    errores.nombre = "El nombre debe tener al menos 3 caracteres.";
  }
  if (limpio.ingredientes.length < 10) {
    errores.ingredientes = "Escribe al menos 10 caracteres en ingredientes.";
  }
  if (!limpio.categoria) {
    errores.categoria = "La categoría es obligatoria.";
  }
  if (!limpio.tiempo) {
    errores.tiempo = "El tiempo de preparación es obligatorio.";
  }

  return {
    valido: Object.keys(errores).length === 0,
    errores,
    limpio,
  };
}