from apps.nucleo.excepciones import Conflicto, NoEncontrado

class RecetaNoEncontrada(NoEncontrado):
    mensaje = "La receta solicitada no existe."

class NombreDuplicado(Conflicto):
    mensaje = "Ya existe una receta con ese nombre."
