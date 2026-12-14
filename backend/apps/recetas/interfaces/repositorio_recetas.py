from abc import ABC, abstractmethod

class LectorRecetas(ABC):
    @abstractmethod
    def listar(self, propietario, texto=None, categoria=None):
        pass

    @abstractmethod
    def obtener_por_id(self, propietario, receta_id):
        pass

    @abstractmethod
    def existe_nombre(self, propietario, nombre, excluir_id=None):
        pass

class EscritorRecetas(ABC):
    @abstractmethod
    def crear(self, propietario, datos):
        pass

    @abstractmethod
    def actualizar(self, receta, datos):
        pass

    @abstractmethod
    def eliminar(self, receta):
        pass

    @abstractmethod
    def guardar_foto(self, receta, archivo):
        pass

class RepositorioRecetas(LectorRecetas, EscritorRecetas, ABC):
    pass
