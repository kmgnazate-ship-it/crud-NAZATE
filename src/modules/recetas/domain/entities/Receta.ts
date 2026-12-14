export interface Coordenada {
  latitud: number;
  longitud: number;
}

export interface Receta {
  id: string;
  nombre: string;
  ingredientes: string;
  categoria: string;
  tiempo: string;
  coordenada?: Coordenada;
  foto?: string;
  fotoLocalUri?: string;
}
