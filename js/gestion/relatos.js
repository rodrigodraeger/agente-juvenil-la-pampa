/* =====================================================================
 * gestion/relatos.js — Qué pasó en la localidad después de cada finde
 * ---------------------------------------------------------------------
 * Datos. Una oración por actividad y por resultado del dado: bien (éxito o
 * éxito crítico), medias (éxito parcial) y mal (fracaso). Todo es ficción:
 * las cantidades que aparecen acá son del juego, ninguna sale de la encuesta.
 * Editable como cualquier dato; si falta el relato de una actividad se usa
 * el genérico.
 * ===================================================================== */

window.AJ = window.AJ || {};
AJ.Gestion = AJ.Gestion || {};

AJ.Gestion.Relatos = (function () {
  'use strict';

  const POR_ID = {
    torneo: {
      bien: 'Se anotaron nueve equipos y la cancha de la escuela quedó chica. El domingo a la tarde todavía había gente pidiendo revancha.',
      medias: 'Jugaron cuatro equipos. Faltó la red de vóley y se resolvió con una soga, pero la final se jugó.',
      mal: 'Llovió el sábado y el domingo ya no fue nadie. Las planillas de inscripción quedaron sin usar.',
    },
    cine: {
      bien: 'Hubo que traer más sillas del club. La película terminó tarde y la plaza siguió llena un rato largo.',
      medias: 'El proyector se cortó dos veces. Quienes se quedaron hasta el final pidieron otra función.',
      mal: 'El viento volteó la pantalla antes de empezar. Se suspendió con la gente ya sentada.',
    },
    lugar: {
      bien: 'El municipio prestó el salón viejo de la estación. El primer sábado fueron veinte jóvenes a pintarlo.',
      medias: 'Consiguieron un aula dos tardes por semana. Sirve para juntarse, aunque hay que devolver la llave a las siete.',
      mal: 'El pedido quedó en una carpeta del municipio. Por ahora la juntada sigue siendo en la vereda.',
    },
    oficios: {
      bien: 'El taller de soldadura llenó el cupo en dos días. Un herrero de la localidad se ofreció a dar la segunda parte.',
      medias: 'Se anotaron doce y terminaron seis. Quienes terminaron ya preguntan por el próximo.',
      mal: 'Ese finde no hubo quien dictara el taller. Se reprogramó sin fecha.',
    },
    feria: {
      bien: 'Doce puestos en la plaza y casi todo vendido antes del mediodía. Tres emprendimientos se conocieron ahí y ya planean compartir puesto.',
      medias: 'Se armaron seis puestos. Se vendió poco y quedaron contactos para la próxima.',
      mal: 'Coincidió con el remate de hacienda y la plaza quedó vacía. Desarmaron a las tres de la tarde.',
    },
    contenido: {
      bien: 'Grabaron un corto con los teléfonos y lo pasaron esa misma noche en el club. Al otro día lo había visto media localidad.',
      medias: 'El wifi no alcanzó para transmitir. Quedó material grabado para editar.',
      mal: 'Se cortó la luz a la hora del taller. Guardaron los equipos sin hacer una sola toma.',
    },
    culturaTurismo: {
      bien: 'La peña juntó a tres generaciones en el salón. Vino gente de dos localidades vecinas.',
      medias: 'Hubo música y poco público. Quienes fueron se quedaron hasta el final.',
      mal: 'El sonido no llegó a tiempo y la gente se fue antes de que empezara.',
    },
    feriaMercado: {
      bien: 'La feria ocupó toda la cuadra de la plaza. Varias familias preguntaron cuándo es la próxima.',
      medias: 'Pocos puestos y una tarde tranquila. Alcanzó para que los emprendimientos se conozcan entre sí.',
      mal: 'Se anotaron dos puestos y uno no fue. Se levantó temprano.',
    },
    mediosComunicacion: {
      bien: 'El programa salió al aire y sonó toda la mañana en el almacén. Llegaron mensajes desde los puestos más alejados.',
      medias: 'Salió grabado y con ruido. Lo escucharon sobre todo las familias de quienes hablaban.',
      mal: 'No hubo señal ni forma de grabar. Quedó el guion escrito para otra vez.',
    },
    capacitacionesPrevencion: {
      bien: 'El taller llenó el aula y la escuela pidió repetirlo para otro curso.',
      medias: 'Fue la mitad de la gente anotada. La charla sirvió y quedó corta de tiempo.',
      mal: 'Se superpuso con un acto escolar y no fue casi nadie.',
    },
    interesesAlternativos: {
      bien: 'El mural quedó terminado en un finde. Ya piden otra pared.',
      medias: 'Arrancaron con ganas y la pintura no alcanzó. Queda la mitad para la próxima.',
      mal: 'La convocatoria no prendió. Fueron tres y decidieron esperar a ser más.',
    },
    // Misiones por zona productiva (ids de gestion/regiones.js).
    este_cerealero_feria_joven: {
      bien: 'Ocho puestos con permiso y lugar fijo en la feria. Dos ya tienen pedidos para el mes que viene.',
      medias: 'Consiguieron lugar en una esquina sin sombra. Vendieron hasta el mediodía.',
      mal: 'El permiso no salió a tiempo y la feria se hizo sin los puestos jóvenes.',
    },
    este_cerealero_wifi_silo: {
      bien: 'La antena quedó arriba del galpón y la señal llega hasta la vereda. El grupo de tecnología ya armó horarios.',
      medias: 'Hay señal de mañana y se cae a la tarde. Alcanza para bajar material y poco más.',
      mal: 'La conexión costaba más de lo que había. El galpón sigue sin señal.',
    },
    este_cerealero_pena_cosecha: {
      bien: 'La peña cerró la trilla con el galpón lleno. Las familias llegaron tarde, cansadas, y se quedaron hasta el final.',
      medias: 'Tocaron los grupos y vino poca gente de la cosecha. Quedó pendiente una segunda fecha.',
      mal: 'La mayoría seguía trabajando esa noche. Se suspendió a último momento.',
    },
    caldenal_pena_dispersa: {
      bien: 'Llegaron camionetas de cinco parajes. Hubo jóvenes que se veían por primera vez desde la primaria.',
      medias: 'Fueron dos parajes de cinco. Quienes fueron intercambiaron teléfonos.',
      mal: 'El camino estaba malo y casi nadie pudo llegar. Sobraron empanadas.',
    },
    caldenal_sendero_cultura: {
      bien: 'El sendero quedó con doce carteles y un relato en cada posta. El primer grupo de visitantes lo recorrió el domingo.',
      medias: 'Pusieron la mitad de los carteles. El resto del recorrido todavía hay que explicarlo de palabra.',
      mal: 'Los carteles no estuvieron listos y el sendero sigue sin marcar.',
    },
    caldenal_voces_del_monte: {
      bien: 'Grabaron a nueve personas mayores en tres parajes. Una copla que nadie tenía anotada ya está en el cuaderno del grupo.',
      medias: 'Llegaron a visitar dos casas. Lo grabado alcanza para empezar.',
      mal: 'Las distancias pudieron más. No se hizo ninguna visita ese finde.',
    },
    oeste_arido_aljibe_escuela: {
      bien: 'El aljibe dejó de perder. El alumnado midió cuánta agua se salvó y colgó el número en la puerta de la escuela.',
      medias: 'Taparon la pérdida más grande. Queda otra que hay que mirar con alguien que sepa.',
      mal: 'Faltó el material para sellar. Quedó hecha la medición y el aljibe sigue perdiendo.',
    },
    oeste_arido_taller_agua: {
      bien: 'El taller pasó por siete puestos en dos días. En tres ya armaron el sistema para reusar el agua.',
      medias: 'Llegaron a cuatro puestos y se quedaron sin combustible. El resto queda para otra salida.',
      mal: 'El ripio estaba cortado por la lluvia de la semana. No se pudo salir.',
    },
    oeste_arido_radio_distancias: {
      bien: 'La radio volvió a salir al aire el sábado a la mañana. El primer aviso fue el del clima y el segundo, un saludo desde un puesto.',
      medias: 'Se escucha hasta la mitad del camino. Falta una antena más alta.',
      mal: 'El equipo no encendió. Hay que conseguir un repuesto que acá no hay.',
    },
    salinas_cuadrilla_joven: {
      bien: 'Turnos cortos, agua y media sombra para toda la cuadrilla. Nadie se descompuso y cobraron al terminar.',
      medias: 'Hubo agua y los turnos se alargaron. La semana que viene se anotan menos.',
      mal: 'No se consiguió sombra ni relevo. A media mañana se suspendió por el calor.',
    },
    salinas_camino_cortado: {
      bien: 'Apareció un tractor con acoplado y la salida se hizo igual. Llegaron embarrados y de buen humor.',
      medias: 'Se reprogramó para el otro finde. Fue la mitad del grupo.',
      mal: 'Salieron igual y quedaron encajados a mitad de camino. Volvieron de noche.',
    },
    salinas_pena_post_cosecha: {
      bien: 'La peña se hizo con el turno ya terminado y vino toda la salina. Bailaron hasta la madrugada.',
      medias: 'Se cruzó con el último turno. Quienes trabajaban llegaron para la última zamba.',
      mal: 'No hubo sonido ni lugar techado. Quedó para cuando termine del todo la temporada.',
    },
    colorado_sur_cuadrilla_cosecha: {
      bien: 'La jornada de derechos se hizo en el mismo galpón, antes del primer turno. Salieron con el recibo explicado y un teléfono para consultas.',
      medias: 'Fue un tercio de quienes se anotaron. El material quedó pegado en la puerta del galpón.',
      mal: 'El horario se pisó con el ingreso y no entró nadie a la charla.',
    },
    colorado_sur_aula_riego: {
      bien: 'Dos cursos recorrieron las compuertas con la gente del consorcio. Volvieron sabiendo medir un turno de riego.',
      medias: 'Fue un solo curso y la recorrida quedó corta. La escuela pidió repetirla.',
      mal: 'La visita se enredó en una discusión entre vecinos por el turno de agua. Se levantó antes de empezar.',
    },
    colorado_sur_pasantia_energia: {
      bien: 'Entraron seis jóvenes, la mitad sin experiencia previa. El parque aceptó sumar una clase de base para quienes recién arrancan.',
      medias: 'Entraron quienes ya sabían. Para el resto quedó la promesa de un segundo llamado.',
      mal: 'Los cupos se cubrieron por otro lado antes de que llegara tu lista.',
    },
    hub_centro_puente_comunidades: {
      bien: 'Las dos comunidades armaron una muestra juntas y cada una puso lo suyo. Ya acordaron compartir la sala un sábado por mes.',
      medias: 'Compartieron la sala esa tarde, cada grupo en su rincón. Al menos se saludaron.',
      mal: 'Ninguna quiso ceder el horario. La actividad no se hizo.',
    },
    hub_centro_radio_cobertura: {
      bien: 'La nota salió a la mañana y a la tarde ya había tres jóvenes preguntando cómo sumarse.',
      medias: 'La nota salió corta y con un dato mal. Sirvió para que se sepa que la Agencia existe.',
      mal: 'En la entrevista se prometió una fecha que todavía no estaba cerrada. Ahora la preguntan en la calle.',
    },
    hub_centro_agenda_unica: {
      bien: 'La agenda salió con todas las fechas y ningún evento se pisó ese mes.',
      medias: 'Se sumaron cuatro comunidades de siete. Las fechas de esas cuatro ya no se pisan.',
      mal: 'Cada comunidad siguió publicando por su lado. Dos eventos cayeron el mismo sábado.',
    },
  };

  const GENERICO = {
    bien: 'Salió como estaba pensado. En la localidad se habló del tema toda la semana.',
    medias: 'Salió con menos de lo previsto. Quedó anotado qué faltó.',
    mal: 'No salió. El equipo se junta el lunes para ver qué pasó.',
  };

  const TONO = { critico: 'bien', exito: 'bien', parcial: 'medias', fracaso: 'mal' };

  function de(id, resultado) {
    const tono = TONO[resultado];
    if (!tono) throw new Error('Resultado de tirada desconocido: ' + resultado);
    const base = (POR_ID[id] || GENERICO)[tono];
    return resultado === 'critico' ? base + ' Nadie esperaba tanto.' : base;
  }

  return { POR_ID, GENERICO, de };
})();
