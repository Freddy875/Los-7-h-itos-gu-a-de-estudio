import type { PreguntaCuestionario } from '../types';

/**
 * Banco de respaldo de 24 preguntas basadas estrictamente en src/data/material.md.
 * Se utiliza automáticamente si Gemini falla o no hay conexión, eligiendo 6 al azar.
 */
export const BANCO_RESPALDO_PREGUNTAS: PreguntaCuestionario[] = [
  {
    pregunta: 'Según el extracto, ¿en qué área se especializó Stephen R. Covey (1932-2012)?',
    opciones: [
      'En el comportamiento efectivo',
      'En las finanzas corporativas',
      'En la psicología infantil',
      'En la ingeniería industrial',
    ],
    correcta: 0,
    explicacion: 'El material señala que Covey fue empresario, profesor, conferenciante y escritor especializado en el comportamiento efectivo.',
    capitulo: 'Extracto',
  },
  {
    pregunta: 'De acuerdo con el material, ¿desde dónde ocurre el verdadero cambio duradero?',
    opciones: [
      'De adentro hacia afuera',
      'De afuera hacia adentro',
      'Por presión de las circunstancias',
      'Mediante premios externos',
    ],
    correcta: 0,
    explicacion: 'Las notas destacan que el verdadero cambio ocurre de adentro hacia afuera.',
    capitulo: 'Los hábitos correctos son el secreto del éxito en la vida',
  },
  {
    pregunta: '¿Qué afirma la cita del capítulo "Los hábitos correctos son el secreto del éxito en la vida"?',
    opciones: [
      'El cambio de carácter es más duradero que el cambio de comportamiento.',
      'El cambio de agenda es más importante que el cambio de carácter.',
      'Las habilidades técnicas sustituyen a la integridad personal.',
      'Los hábitos solo funcionan si se imponen desde el exterior.',
    ],
    correcta: 0,
    explicacion: 'La cita textual establece que el cambio de carácter es más duradero que el cambio de comportamiento.',
    capitulo: 'Los hábitos correctos son el secreto del éxito en la vida',
  },
  {
    pregunta: 'Según las notas, ¿qué cualidades solo pueden surgir del interior?',
    opciones: [
      'Fidelidad, integridad y honradez',
      'Rapidez, memoria y puntualidad',
      'Popularidad, carisma y riqueza',
      'Autoridad, fuerza y obediencia',
    ],
    correcta: 0,
    explicacion: 'El texto indica que cualidades como la fidelidad, integridad y honradez solo pueden surgir del interior.',
    capitulo: 'Los hábitos correctos son el secreto del éxito en la vida',
  },
  {
    pregunta: '¿Cómo define el material a los paradigmas?',
    opciones: [
      'Los lentes a través de los cuales vemos el mundo que nos rodea',
      'Reglas estrictas para organizar una agenda semanal',
      'Hábitos físicos que se entrenan durante treinta días',
      'Acuerdos escritos entre miembros de un equipo de trabajo',
    ],
    correcta: 0,
    explicacion: 'Los paradigmas se describen como los lentes a través del cual vemos el mundo que nos rodea.',
    capitulo: 'Céntrate en áreas especificas de tu vida y modifica tus paradigmas para iniciar un cambio duradero.',
  },
  {
    pregunta: 'En la historia del metro que vivió Stephen Covey, ¿qué cambió su irritación por compasión?',
    opciones: [
      'Saber que acababan de salir del hospital donde había muerto la madre de los niños',
      'Que el padre les pidió disculpas en voz alta a todos los pasajeros',
      'Que los niños se durmieron al llegar a la siguiente estación',
      'Que otro pasajero intervino para calmar el vagón',
    ],
    correcta: 0,
    explicacion: 'Al conocer la pérdida reciente de la esposa y madre, el paradigma de Covey cambió de enfado a compasión y voluntad de ayudar.',
    capitulo: 'Céntrate en áreas especificas de tu vida y modifica tus paradigmas para iniciar un cambio duradero.',
  },
  {
    pregunta: '¿Qué significa ser proactivo según la cita inicial del capítulo sobre proactividad?',
    opciones: [
      'Asumir la responsabilidad de tus actos en lugar de culpar a las circunstancias',
      'Trabajar más horas que el resto del equipo para evitar críticas',
      'Preocuparse constantemente por el clima, la política y la economía',
      'Esperar a que un gerente solicite cada tarea antes de actuar',
    ],
    correcta: 0,
    explicacion: 'La cita señala que ser proactivo significa asumir la responsabilidad de tus actos en lugar de culpar a las circunstancias.',
    capitulo: 'Debemos desarrollar nuestra capacidad proactiva en vez de reactiva',
  },
  {
    pregunta: '¿Cuáles son los dos círculos concéntricos con los que Covey describe a las personas proactivas?',
    opciones: [
      'Círculo de preocupación y círculo de influencia',
      'Círculo de urgencia y círculo de importancia',
      'Círculo de eficiencia y círculo de sinergia',
      'Círculo de carácter y círculo de comportamiento',
    ],
    correcta: 0,
    explicacion: 'Covey explica la proactividad mediante el círculo de preocupación y el círculo de influencia.',
    capitulo: 'Debemos desarrollar nuestra capacidad proactiva en vez de reactiva',
  },
  {
    pregunta: 'Según el capítulo sobre proactividad, ¿cuándo crece el círculo de influencia?',
    opciones: [
      'Cuando nos enfocamos en lo que sí podemos cambiar',
      'Cuando nos preocupamos más por el clima, la política y la economía',
      'Cuando evitamos asumir responsabilidades ante un problema',
      'Cuando dejamos que las circunstancias dicten nuestro estado de ánimo',
    ],
    correcta: 0,
    explicacion: 'El círculo de influencia crece al enfocarnos en lo que podemos cambiar y se reduce al centrarnos en lo que no controlamos.',
    capitulo: 'Debemos desarrollar nuestra capacidad proactiva en vez de reactiva',
  },
  {
    pregunta: 'De acuerdo con el cierre del capítulo de proactividad, ¿cuál es el verdadero problema?',
    opciones: [
      'No es el problema en sí, sino cómo se reacciona ante él',
      'No contar con suficiente tiempo libre cada semana',
      'No poder controlar las facturas, los préstamos y el clima',
      'Tener demasiados objetivos anotados en una agenda',
    ],
    correcta: 0,
    explicacion: 'Las notas recuerdan que el verdadero problema no es el problema en sí, sino cómo se reacciona ante él.',
    capitulo: 'Debemos desarrollar nuestra capacidad proactiva en vez de reactiva',
  },
  {
    pregunta: '¿Qué ejemplo extremo de proactividad presenta el libro durante la Segunda Guerra Mundial?',
    opciones: [
      'Victor Frankl en campos de concentración alemanes',
      'David Lilienthal en la Comisión de Energía Atómica',
      'Un médico que receta sin escuchar al paciente',
      'Un leñador que no se detiene a afilar su herramienta',
    ],
    correcta: 0,
    explicacion: 'Victor Frankl centró su atención en su mente, lo único que podía controlar, respondiendo en lugar de solo reaccionar.',
    capitulo: 'Debemos desarrollar nuestra capacidad proactiva en vez de reactiva',
  },
  {
    pregunta: 'Según el capítulo sobre crear imágenes mentales concretas, ¿cuántas veces hacemos las cosas?',
    opciones: [
      '2 veces: primero en nuestra mente y luego en el mundo real',
      '3 veces: en la agenda, en el equipo y en el archivo final',
      '1 sola vez: improvisando sobre la marcha',
      '4 veces: una por cada cuadrante de prioridad',
    ],
    correcta: 0,
    explicacion: 'El texto afirma que primero concebimos la idea en nuestra mente y luego la ejecutamos en el mundo real.',
    capitulo: 'Aprender a crear imágenes mentales concretas y mensajes claros sobre tu objetivo',
  },
  {
    pregunta: '¿Qué ejercicio de visualización propone el material para reflexionar sobre la eficacia de tu vida?',
    opciones: [
      'Pensar en qué te gustaría que dijeran en tu funeral si murieras hoy',
      'Imaginar cuánto dinero tendrías en cinco años',
      'Visualizar una reunión semanal sin interrupciones',
      'Recordar los errores cometidos durante el último mes',
    ],
    correcta: 0,
    explicacion: 'El material invita a reflexionar sobre qué te gustaría que dijeran en tu funeral para enfocar lo que realmente importa.',
    capitulo: 'Aprender a crear imágenes mentales concretas y mensajes claros sobre tu objetivo',
  },
  {
    pregunta: '¿Qué diferencia señala el material entre trabajar con eficiencia y trabajar con eficacia?',
    opciones: [
      'Con eficiencia se pueden lograr objetivos que al final no importan; ser efectivo es perseguir lo que verdaderamente importa',
      'La eficiencia solo aplica a la vida espiritual y la eficacia al trabajo físico',
      'La eficiencia requiere planificación y la eficacia consiste en improvisar rápido',
      'No existe ninguna diferencia entre avanzar rápido y avanzar en la dirección correcta',
    ],
    correcta: 0,
    explicacion: 'El texto explica que sin un objetivo claro se puede progresar en la dirección equivocada; ser efectivo implica enfocarse en lo que realmente importa.',
    capitulo: 'Aprender a crear imágenes mentales concretas y mensajes claros sobre tu objetivo',
  },
  {
    pregunta: '¿Para qué sirve redactar tu declaración de ideología según el capítulo de objetivos?',
    opciones: [
      'Para aclarar tus principios y valores fundamentales y guiar tus acciones',
      'Para delegar tareas urgentes pero no importantes a otros',
      'Para medir cuántas horas dedicas a ver televisión',
      'Para convencer a otros en una negociación ganar-perder',
    ],
    correcta: 0,
    explicacion: 'La declaración de ideología aclara principios y valores fundamentales que forman los cimientos y guían tus acciones.',
    capitulo: 'Aprender a crear imágenes mentales concretas y mensajes claros sobre tu objetivo',
  },
  {
    pregunta: 'En la matriz Eisenhower de 4 cuadrantes propuesta por Covey, ¿cuál categoría señala el material como la más importante?',
    opciones: [
      'Cosas importantes y no urgentes',
      'Cosas urgentes pero no importantes',
      'Cosas ni importantes ni urgentes',
      'Cosas que acaparan atención inmediata sin impacto',
    ],
    correcta: 0,
    explicacion: 'El material indica explícitamente que la segunda categoría (cosas importantes y no urgentes) es la más importante.',
    capitulo: 'Establece tus prioridades y busca resultados que sean beneficiosos para todos',
  },
  {
    pregunta: 'En la subsección "Mentalidad de ganar ganar", ¿qué dos cualidades se requieren para crear una atmósfera de confianza mutua?',
    opciones: [
      'Ser sensibles y pacientes',
      'Ser rápidos y competitivos',
      'Ser estrictos y reservados',
      'Ser distantes y exigentes',
    ],
    correcta: 0,
    explicacion: 'Las notas señalan que para tener mentalidad de ganar-ganar debemos ser sensibles y pacientes.',
    capitulo: 'Establece tus prioridades y busca resultados que sean beneficiosos para todos',
  },
  {
    pregunta: '¿Cuál es considerada la moneda más valiosa del banco emocional según la cita del capítulo?',
    opciones: [
      'La confianza, demostrada al cumplir las promesas',
      'La rapidez para dar consejos sin preguntar',
      'El dinero invertido en regalos costosos',
      'Evitar cualquier conversación difícil',
    ],
    correcta: 0,
    explicacion: 'La cita indica que cumplir las promesas es una señal de confianza, la moneda más valiosa del banco emocional.',
    capitulo: 'Establece buenas relaciones con los demás realizando depósitos en sus cuentas bancarias emocionales',
  },
  {
    pregunta: '¿Qué ejemplo usa el texto para mostrar que solemos escuchar para responder en lugar de comprender?',
    opciones: [
      'Un médico que receta pastillas sin siquiera escucharnos',
      'Un pasajero en un taxi ocupado por otra persona',
      'Un jefe que asigna tareas urgentes a última hora',
      'Un escritor que publica sin revisar su borrador',
    ],
    correcta: 0,
    explicacion: 'El material pregunta cómo nos sentiríamos si el médico nos diera pastillas sin escucharnos para ilustrar la falta de escucha empática.',
    capitulo: 'Establece buenas relaciones con los demás realizando depósitos en sus cuentas bancarias emocionales',
  },
  {
    pregunta: 'Según las 4 formas de mantener relaciones excelentes, ¿qué demuestra la integridad personal y lealtad hacia los demás?',
    opciones: [
      'Estar dispuesto a defender a alguien en su ausencia en lugar de hablar mal de la gente',
      'Escuchar únicamente para preparar la siguiente respuesta rápida',
      'Evitar reconocer errores para no mostrar debilidad',
      'Presionar a la otra persona hasta cerrar un acuerdo',
    ],
    correcta: 0,
    explicacion: 'El material destaca que hablar mal de la gente es lo contrario de la integridad y que defender a alguien en su ausencia es signo de cortesía.',
    capitulo: 'Establece buenas relaciones con los demás realizando depósitos en sus cuentas bancarias emocionales',
  },
  {
    pregunta: '¿Cómo define el material la sinergia en términos matemáticos simples?',
    opciones: [
      'Uno más uno debe ser mayor que dos',
      'Cien pasos valen más que mil',
      'Dos partes iguales se anulan entre sí',
      'Cuatro cuadrantes dividen el día en partes iguales',
    ],
    correcta: 0,
    explicacion: 'La sinergia aparece cuando la suma es más que las partes combinadas: uno más uno debe ser mayor que dos.',
    capitulo: 'Ser respetuoso y abierto son los requisitos esenciales para conseguir sinergia',
  },
  {
    pregunta: '¿Qué hizo David Lilienthal al asumir la dirección de la Comisión de Energía Atómica pese a las críticas?',
    opciones: [
      'Dedicó las primeras semanas a que su equipo se conociera para crear confianza',
      'Reemplazó a todos los expertos que tenían opiniones diferentes',
      'Impuso horarios estrictos sin permitir reuniones grupales',
      'Separó a cada miembro para evitar discrepancias',
    ],
    correcta: 0,
    explicacion: 'Lilienthal dedicó las primeras semanas a que el equipo se conociera, creando un ambiente saludable y grandes resultados.',
    capitulo: 'Ser respetuoso y abierto son los requisitos esenciales para conseguir sinergia',
  },
  {
    pregunta: '¿Qué metáfora representa el séptimo hábito de cuidar las 4 dimensiones de la vida?',
    opciones: [
      'Afilar el hacha, como el leñador que se detiene para seguir cortando con eficacia',
      'Hacer depósitos en una cuenta bancaria cada semana',
      'Cambiar de lentes al entrar a un vagón del metro',
      'Dibujar dos círculos concéntricos en una libreta',
    ],
    correcta: 0,
    explicacion: 'El séptimo hábito se ilustra con el leñador que dedica tiempo a afilar el hacha para mantener su eficacia.',
    capitulo: 'Dedica tiempo para mejorar tu vida física, espiritual, mental y social para seguir siendo muy efectivo',
  },
  {
    pregunta: 'Según el capítulo "Prueba esto", ¿qué acción concreta se recomienda practicar al escuchar a alguien con un problema?',
    opciones: [
      'Escuchar con empatía y hacer preguntas sobre lo que le molesta, en lugar de divagar sobre tus experiencias',
      'Contarle de inmediato una historia propia más difícil para animarlo',
      'Darle una lista escrita de sus errores antes de que termine de hablar',
      'Cambiar de tema rápidamente para evitar emociones incómodas',
    ],
    correcta: 0,
    explicacion: 'La sección "Prueba esto" recomienda observar, escuchar con empatía y hacer preguntas en lugar de divagar sobre experiencias propias.',
    capitulo: 'Prueba esto',
  },
];

/**
 * Selecciona 6 preguntas aleatorias intentando evitar las que ya aparecieron recientemente.
 */
export function seleccionarPreguntasRespaldo(evitarPreguntas: string[] = []): PreguntaCuestionario[] {
  const evitarNormalizado = new Set(evitarPreguntas.map((p) => p.trim().toLowerCase()));
  const frescas = BANCO_RESPALDO_PREGUNTAS.filter(
    (q) => !evitarNormalizado.has(q.pregunta.trim().toLowerCase())
  );
  const repetidas = BANCO_RESPALDO_PREGUNTAS.filter((q) =>
    evitarNormalizado.has(q.pregunta.trim().toLowerCase())
  );

  const barajar = <T,>(arr: T[]): T[] => {
    const copia = [...arr];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  };

  const combinadas = [...barajar(frescas), ...barajar(repetidas)];
  return combinadas.slice(0, 6);
}
