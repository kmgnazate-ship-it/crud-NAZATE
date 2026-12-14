from apps.recetas.excepciones import NombreDuplicado, RecetaNoEncontrada
from apps.recetas.interfaces.repositorio_recetas import RepositorioRecetas

class ServicioRecetas:
    def __init__(self, repositorio: RepositorioRecetas):
        self._repositorio = repositorio

    def listar(self, usuario, texto=None, categoria=None):
        texto = texto.strip() if texto else None
        return self._repositorio.listar(usuario, texto, categoria)

    def obtener(self, usuario, receta_id):
        receta = self._repositorio.obtener_por_id(usuario, receta_id)
        if receta is None:
            raise RecetaNoEncontrada()
        return receta

    def crear(self, usuario, datos):
        # Idempotencia para sincronización offline-first (SQLite -> Django)
        receta_id = datos.get("id")
        if receta_id:
            existente = self._repositorio.obtener_por_id(usuario, receta_id)
            if existente is not None:
                return existente
        self._validar_nombre_disponible(usuario, datos["nombre"])
        return self._repositorio.crear(usuario, datos)

    def actualizar(self, usuario, receta_id, datos):
        receta = self.obtener(usuario, receta_id)
        if "nombre" in datos:
            self._validar_nombre_disponible(usuario, datos["nombre"], excluir_id=receta.id)
        return self._repositorio.actualizar(receta, datos)

    def eliminar(self, usuario, receta_id):
        self._repositorio.eliminar(self.obtener(usuario, receta_id))

    def subir_foto(self, usuario, receta_id, archivo):
        receta = self.obtener(usuario, receta_id)
        return self._repositorio.guardar_foto(receta, archivo)

    def _validar_nombre_disponible(self, usuario, nombre, excluir_id=None):
        if self._repositorio.existe_nombre(usuario, nombre, excluir_id):
            raise NombreDuplicado()
