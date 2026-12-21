import type { Dictionary } from "./dictionaries";

/**
 * Spanish dictionary. Must structurally match the English dictionary
 * (enforced by the `Dictionary` type and by scripts/check-translations.ts).
 * Reviewed for tone and grammar appropriate to a healthcare practice.
 */
const es: Dictionary = {
  meta: {
    siteName: "Clark Spine and Pain Relief",
    defaultTitle: "Clark Spine and Pain Relief | Quiropráctico en Clark, NJ",
    defaultDescription:
      "El Dr. James Garabo, DC ofrece atención quiropráctica y alivio del dolor en Clark, Nueva Jersey, con enfoque en el dolor de columna y las lesiones por accidentes de auto.",
    ogImageAlt: "Clark Spine and Pain Relief en Clark, Nueva Jersey",
  },

  common: {
    skipToContent: "Saltar al contenido principal",
    call: "Llamar",
    email: "Correo",
    fax: "Fax",
    address: "Dirección",
    officeHours: "Horario de Oficina",
    closed: "Cerrado",
    byAppointment: "Solo con cita",
    getDirections: "Cómo llegar",
    menu: "Menú",
    closeMenu: "Cerrar menú",
    openMenu: "Abrir menú",
    language: "Idioma",
    currentLanguage: "Español",
    breadcrumb: "Ruta de navegación",
  },

  nav: {
    home: "Inicio",
    about: "Nosotros",
    services: "Servicios",
    autoAccidents: "Atención por Accidentes",
    patientCenter: "Centro del Paciente",
    contact: "Contacto",
    schedule: "Programar Cita",
    patientForms: "Formularios para Pacientes",
  },

  footer: {
    orgName: "Garabo Chiropractic Health Center, PC",
    description:
      "Atención quiropráctica y alivio del dolor en Clark, Nueva Jersey, con enfoque en el dolor de columna y las lesiones por accidentes de auto.",
    quickLinks: "Enlaces Rápidos",
    contactHeading: "Contacto",
    hoursHeading: "Horario de Oficina",
    rightsReserved: "Todos los derechos reservados.",
    disclaimer:
      "La información de este sitio web tiene únicamente fines educativos generales y no constituye consejo médico ni crea una relación médico–paciente.",
    days: {
      monday: "Lunes",
      tuesday: "Martes",
      wednesday: "Miércoles",
      thursday: "Jueves",
      friday: "Viernes",
      saturday: "Sábado",
      sunday: "Domingo",
    },
    daysShort: {
      monday: "Lun",
      tuesday: "Mar",
      wednesday: "Mié",
      thursday: "Jue",
      friday: "Vie",
      saturday: "Sáb",
      sunday: "Dom",
    },
  },

  home: {
    metaTitle: "Clark Spine and Pain Relief | Quiropráctico en Clark, NJ",
    metaDescription:
      "Atención quiropráctica para el dolor de espalda, cuello, ciática y lesiones por accidentes de auto en Clark, Nueva Jersey. Dr. James Garabo, DC. Programe una cita hoy.",
    hero: {
      eyebrow: "Aceptando nuevos pacientes · Clark, NJ",
      titleSegments: [
        { text: "Alivio del dolor por ", accent: false },
        { text: "accidentes de auto", accent: true },
        { text: " y de columna", accent: false },
      ],
      subtitle:
        "Atención con experiencia para el latigazo cervical, el dolor de cuello, el dolor de espalda, la ciática y otras lesiones tras un accidente de vehículo motorizado — además de atención quiropráctica habitual para la columna y el dolor.",
      provider: "Dr. James Garabo, DC",
      providerNote: "Trauma Qualified · MRI Qualified · Más de 35 años de experiencia",
      primaryCta: "Programar una Cita",
      secondaryCta: "Atención de Accidentes",
      callLabel: "o llame al",
    },
    stats: {
      heading: "La práctica en resumen",
      items: [
        { value: "35+", label: "Años de experiencia" },
        { value: "1991", label: "Establecido en Clark, NJ" },
        { value: "Palmer", label: "College of Chiropractic" },
        { value: "MCO-3710", label: "Licencia de NJ" },
      ],
    },
    autoAccident: {
      eyebrow: "Atención de Lesiones por Accidente de Auto",
      heading: "¿Tuvo un accidente de auto recientemente?",
      body: "Tras un accidente de vehículo motorizado, una evaluación quiropráctica puede ayudar a identificar lesiones y a iniciar un plan de tratamiento claro. Algunos síntomas no son evidentes de inmediato y pueden aparecer en los días siguientes.",
      issuesLabel: "Síntomas que evaluamos con frecuencia",
      issues: [
        "Latigazo cervical y dolor de cuello",
        "Dolor de espalda y rigidez",
        "Dolores de cabeza",
        "Dolor irradiado, entumecimiento u hormigueo",
        "Concusiones y lesiones ortopédicas",
      ],
      provideLabel: "Evaluación y documentación en la oficina",
      provides: [
        "Rayos X en sitio y un examen físico y neurológico",
        "Interpretación de MRI, correlacionada con sus síntomas",
        "Registros e informes completos para aseguradoras y abogados",
        "Referencias rápidas para MRI y a especialistas",
      ],
      note: "La práctica ha atendido a pacientes de accidentes de vehículo motorizado en Nueva Jersey por más de tres décadas.",
      primaryCta: "Atención de Accidentes",
      secondaryCta: "Programar una Cita",
    },
    services: {
      eyebrow: "Lo Que Tratamos",
      heading: "Atención integral de columna y dolor",
      body: "Atención quiropráctica enfocada para diversas condiciones de la columna y lesiones musculoesqueléticas — con la recuperación de accidentes de auto como especialidad principal.",
      featured: {
        badge: "Especialidad principal",
        title: "Lesiones por accidentes de auto",
        body: "Evaluación, tratamiento y documentación completa del latigazo cervical, las lesiones de disco y el trauma espinal tras un accidente de vehículo motorizado.",
        conditionsLabel: "Tratamos comúnmente",
        conditions: [
          "Latigazo cervical (WAD)",
          "Hernia de disco",
          "Lesiones de tejidos blandos",
          "Dolor irradiado",
        ],
        cta: "Atención de Accidentes",
      },
      items: [
        {
          icon: "spine",
          title: "Dolor de espalda",
          body: "Atención para el dolor de espalda alta, media y baja.",
        },
        {
          icon: "neck",
          title: "Dolor de cuello",
          body: "Dolor y rigidez de la columna cervical.",
        },
        {
          icon: "sciatica",
          title: "Ciática",
          body: "Dolor del nervio ciático y radiculopatía.",
        },
        {
          icon: "orthopedic",
          title: "Lesiones ortopédicas",
          body: "Lesiones de rodilla, hombro, brazo, mano y pie.",
        },
        {
          icon: "shockwave",
          title: "Terapia de ondas de choque",
          body: "Terapia por ondas de presión acústica para tejidos blandos lesionados, cuando esté clínicamente indicada.",
        },
        {
          icon: "mri",
          title: "Interpretación de MRI",
          body: "Revisión e informe de imágenes de la columna.",
        },
      ],
      exploreCta: "Ver todos los servicios",
    },
    approach: {
      heading: "Un camino claro hacia el alivio",
      steps: [
        {
          title: "Programe una cita",
          body: "Programe en línea o llame a la oficina. Los nuevos pacientes son bienvenidos.",
        },
        {
          title: "Evaluación en la oficina",
          body: "Un examen completo y las imágenes necesarias conducen a un diagnóstico preciso.",
        },
        {
          title: "Su plan de cuidado",
          body: "Un plan de tratamiento individualizado y a corto plazo enfocado en aliviar su dolor.",
        },
        {
          title: "Comience el cuidado y siga su progreso",
          body: "Inicie su plan y revise su progreso en cada visita, ajustándolo a medida que mejora.",
        },
      ],
    },
    cta: {
      heading: "¿Listo para comenzar?",
      body: "Programe una cita en línea o llame a la oficina y nuestro equipo le ayudará a encontrar un horario.",
      button: "Programar una Cita",
    },
  },

  about: {
    metaTitle: "Sobre el Dr. James Garabo, DC",
    metaDescription:
      "Conozca al Dr. James Garabo, DC — graduado del Palmer College of Chiropractic, con licencia en Nueva Jersey desde 1989, quien fundó Clark Spine and Pain Relief en Clark, NJ en 1991.",
    heroEyebrow: "Sobre nosotros",
    heroTitle: "Atención quiropráctica en Clark desde 1991",
    heroSubtitle:
      "Clark Spine and Pain Relief es el consultorio del Dr. James Garabo, DC, al servicio de Clark, Nueva Jersey y las comunidades cercanas.",
    imageAlt:
      "Dr. James Garabo, DC, propietario y director clínico de Clark Spine and Pain Relief",
    doctor: {
      eyebrow: "Conozca al doctor",
      heading: "James Garabo, DC",
      role: "Propietario y Director Clínico",
      paragraphs: [
        "El Dr. James Garabo fundó Clark Spine and Pain Relief — Garabo Chiropractic Health Center, PC — en Clark, Nueva Jersey en 1991, y ha dirigido el consultorio desde entonces. Obtuvo su título de Doctor en Quiropráctica en el Palmer College of Chiropractic de Davenport, Iowa, en 1988, y tiene licencia en Nueva Jersey desde 1989.",
        "Su trabajo diario se centra en el dolor mecánico de la columna: dolor de espalda y de cuello, ciática, dolores de cabeza y dolor irradiado, además de lesiones por accidentes automovilísticos y caídas. Buena parte de su formación continua se ha dedicado a las imágenes de la columna — está calificado en MRI, cuenta con calificación hospitalaria (Hospital Qualified) y completó una mini-especialización (mini-fellowship) en neurorradiología — y a la atención de lesiones traumáticas, y aporta experiencia como perito y en tribunales a los casos de lesiones.",
        "Cada plan de atención comienza con un examen y una explicación sencilla de lo que significan los hallazgos. El tratamiento se adapta a cada persona, y se recomiendan estudios de imagen o la derivación a otro profesional cuando ese es el paso correcto.",
      ],
    },
    highlights: {
      label: "El consultorio en resumen",
      items: [
        { value: "35+ años", label: "Atendiendo pacientes en Nueva Jersey" },
        { value: "Desde 1991", label: "Al servicio de Clark y sus alrededores" },
        { value: "Palmer College", label: "Doctor en Quiropráctica, 1988" },
        { value: "Trauma Qualified", label: "Atención de lesiones y colisiones" },
      ],
    },
    credentials: {
      eyebrow: "Credenciales",
      heading: "Formación y trayectoria profesional",
      intro:
        "La formación, las licencias y la experiencia clínica detrás del enfoque del Dr. Garabo para la atención de sus pacientes.",
      education: {
        title: "Educación",
        items: [
          {
            main: "Doctor en Quiropráctica",
            sub: "Palmer College of Chiropractic · Davenport, IA · 1988",
          },
          {
            main: "National Board of Chiropractic Examiners",
            sub: "Partes I y II · 1986–1987",
          },
        ],
      },
      licensure: {
        title: "Licencias",
        items: [
          { main: "Licencia quiropráctica de Nueva Jersey", sub: "Activa · #MCO-3710" },
          { main: "Con licencia y en ejercicio desde 1989", sub: "" },
        ],
      },
      leadership: {
        title: "Dirección del consultorio",
        items: [
          {
            main: "Fundador, propietario y director clínico",
            sub: "Clark Spine and Pain Relief · Clark, NJ · 1991 – Presente",
          },
          {
            main: "Doctor asociado",
            sub: "Delano Family Chiropractic Center · Bloomfield, NJ · 1989 – 1991",
          },
          {
            main: "Experiencia como perito y en tribunales",
            sub: "Testimonio médico-legal en casos de lesiones",
          },
        ],
      },
      training: {
        title: "Formación clínica avanzada",
        items: [
          { main: "Trauma Qualified", sub: "Atención de casos de colisión y lesiones" },
          {
            main: "Equipo de trauma de la Academy of Chiropractic",
            sub: "Miembro desde 2018",
          },
          { main: "Calificado en MRI", sub: "Interpretación de MRI de columna" },
          { main: "Calificación hospitalaria (Hospital Qualified)", sub: "" },
          {
            main: "Mini-especialización en neurorradiología",
            sub: "Estudio avanzado de imágenes",
          },
          {
            main: "Formación en reconstrucción de accidentes",
            sub: "Cursos de posgrado sobre dinámica de choques y fuerzas de colisión",
          },
          {
            main: "Formación en evaluación de deficiencias",
            sub: "Cursos sobre las AMA Guides to the Evaluation of Permanent Impairment",
          },
        ],
      },
    },
    focus: {
      eyebrow: "Áreas de enfoque",
      heading: "Áreas de estudio avanzado",
      intro:
        "Temas a los que el Dr. Garabo ha dedicado estudio adicional, y lo que cada uno significa para su visita.",
      items: [
        {
          title: "Imágenes de columna y MRI",
          body: "Lectura de estudios de MRI y radiografías de la columna, incluidas lesiones nuevas junto a desgaste previo, relacionando los hallazgos con sus síntomas y su examen.",
        },
        {
          title: "Biomecánica de la columna",
          body: "Cómo se mueve la columna y se mantiene estable, y cómo las lesiones de ligamentos o discos pueden alterar ese movimiento, para tratar el origen del dolor.",
        },
        {
          title: "Trauma y lesiones por colisión",
          body: "Cómo afectan al cuerpo las fuerzas de un choque, y la evaluación de lesiones por accidentes de auto y caídas, incluidos síntomas que aparecen días después.",
        },
        {
          title: "Evaluación ortopédica y neurológica",
          body: "Pruebas manuales y neurológicas que ayudan a distinguir la afectación nerviosa del dolor articular o muscular.",
        },
        {
          title: "Rehabilitación y cuidado activo",
          body: "Trabajo de movimiento y ejercicio que ayuda a mantener entre visitas el progreso logrado en el consultorio.",
        },
        {
          title: "Documentación y atención colaborativa",
          body: "Registros e informes claros para su médico de cabecera, un especialista o un abogado cuando su caso lo requiera.",
        },
      ],
    },
    approach: {
      eyebrow: "Cómo trabajamos",
      heading: "Nuestro enfoque de atención",
      intro:
        "Tres cosas que puede esperar en Clark Spine and Pain Relief, desde la primera visita.",
      items: [
        {
          title: "Evaluación cuidadosa",
          body: "Su visita comienza con su historial y un examen, con estudios de imagen cuando hacen falta, antes de definir cualquier plan de tratamiento.",
        },
        {
          title: "Planes de tratamiento claros",
          body: "Le explicamos en lenguaje sencillo qué significan los hallazgos, qué atención se recomienda y qué esperar a lo largo del proceso.",
        },
        {
          title: "Atención individualizada",
          body: "El tratamiento se adapta a sus hallazgos, a su historial de salud y a lo que su cuerpo puede tolerar, no a una rutina fija.",
        },
      ],
    },
    insurance: {
      heading: "Seguros y cobertura",
      body: "La cobertura y la participación varían según el plan. El Centro del Paciente enumera los planes de seguro y las opciones de pago con los que trabaja este consultorio, y nuestra oficina puede ayudarle a confirmar sus beneficios antes de su primera visita.",
      linkLabel: "Ver seguros y opciones de pago",
    },
  },

  services: {
    metaTitle: "Servicios Quiroprácticos en Clark, NJ | Clark Spine",
    metaDescription:
      "Servicios quiroprácticos en Clark Spine and Pain Relief: atención para el dolor de espalda y cuello, ciática, dolores de cabeza, lesiones por accidentes de auto y diagnóstico en sitio.",
    heroEyebrow: "Lo Que Hacemos",
    heroTitle: "Nuestros servicios",
    heroSubtitle: "Atención quiropráctica integral, bajo un mismo techo.",
    conditionsLabel: "Condiciones que atendemos",
    accidentLink: "Atención por lesiones en accidentes de auto",
    credentialsNote: {
      body: "El Dr. James Garabo, DC está calificado en MRI y en trauma, cuenta con calificación hospitalaria (Hospital Qualified) y completó una mini-especialización (mini-fellowship) en neurorradiología.",
      linkLabel: "Vea la formación y credenciales del Dr. Garabo",
    },
    categories: [
      {
        id: "conditions",
        title: "Condiciones que tratamos",
        description:
          "Desde lesiones agudas hasta condiciones crónicas de la columna, ofrecemos atención específica para diversos diagnósticos musculoesqueléticos.",
        items: [
          {
            icon: "car",
            title: "Lesiones por accidentes de auto",
            body: "Evaluación, tratamiento y documentación de las lesiones por accidentes de vehículo motorizado, incluyendo latigazo y lesiones de disco.",
            conditions: [
              "Latigazo (WAD)",
              "Hernia de disco",
              "Lesiones de tejidos blandos",
              "Radiculopatía por trauma",
            ],
          },
          {
            icon: "spine",
            title: "Dolor de espalda",
            body: "Atención para el dolor de espalda alta, media y baja mediante ajustes quiroprácticos, terapia de tejidos blandos y estrategias de rehabilitación.",
            conditions: [
              "Hernia de disco",
              "Esguince / distensión lumbar",
              "Síndrome facetario",
              "Estenosis espinal",
            ],
          },
          {
            icon: "neck",
            title: "Dolor de cuello",
            body: "Diagnóstico y manejo del dolor mecánico cervical, incluyendo lesiones de latigazo por accidentes de auto.",
            conditions: [
              "Hernia de disco cervical",
              "Latigazo (WAD)",
              "Radiculopatía cervical",
              "Espasmo muscular",
            ],
          },
          {
            icon: "sciatica",
            title: "Ciática",
            body: "Identificación del origen del dolor irradiado en la pierna y creación de un plan de tratamiento específico.",
            conditions: [
              "Hernia de disco lumbar",
              "Síndrome del piriforme",
              "Estenosis espinal",
              "Compresión de raíz nerviosa",
            ],
          },
          {
            icon: "headache",
            title: "Dolores de cabeza",
            body: "Evaluación y manejo conservador de los dolores de cabeza con un componente cervical (relacionado con el cuello).",
            conditions: [
              "Dolores de cabeza cervicogénicos",
              "Dolores de cabeza tensionales",
              "Dolores post-concusión",
            ],
          },
          {
            icon: "nerve",
            title: "Dolor irradiado",
            body: "Atención para el dolor, entumecimiento o debilidad que se irradia de la columna a las extremidades, correlacionando los hallazgos con las imágenes.",
            conditions: [
              "Radiculopatía de extremidad superior",
              "Radiculopatía de extremidad inferior",
            ],
          },
          {
            icon: "orthopedic",
            title: "Lesiones ortopédicas",
            body: "Evaluación y atención de lesiones en las articulaciones y extremidades, con referencia a un especialista ortopédico cuando sea necesario.",
            conditions: ["Rodillas", "Hombros", "Brazos y manos", "Pies"],
          },
          {
            icon: "concussion",
            title: "Concusión",
            body: "Una concusión puede ser una lesión cerebral traumática (TBI) o una lesión cerebral traumática leve (mTBI). Evaluamos las lesiones de cabeza y cuello tras una caída o colisión y lo referimos al especialista adecuado cuando sea necesario.",
            conditions: [
              "Dolores post-concusión",
              "Lesiones de cuello con trauma craneal",
            ],
          },
          {
            icon: "anxiety",
            title: "Ansiedad",
            body: "El estrés y la ansiedad suelen aparecer tras una lesión o un accidente. Tomamos en cuenta estos síntomas en su atención y lo referimos al proveedor adecuado cuando corresponde.",
            conditions: [
              "Ansiedad tras un accidente",
              "Estrés relacionado con el dolor o la lesión",
            ],
          },
        ],
      },
      {
        id: "treatments",
        title: "Tratamientos y terapias",
        description:
          "Tratamientos prácticos y basados en la evidencia diseñados para aliviar el dolor y apoyar la curación natural del cuerpo.",
        items: [
          {
            icon: "adjustment",
            title: "Manipulación espinal",
            body: "Ajustes quiroprácticos precisos y controlados para restaurar el movimiento articular y reducir el dolor. Las técnicas se adaptan a la condición, edad y comodidad de cada paciente, con opciones de baja fuerza disponibles.",
            conditions: [],
          },
          {
            icon: "shockwave",
            title: "Terapia de ondas de choque",
            body: "La terapia de ondas de choque extracorpórea utiliza ondas de presión acústica para apoyar la curación de los tejidos blandos lesionados. La idoneidad se determina caso por caso.",
            conditions: [],
          },
          {
            icon: "orthotics",
            title: "Ortesis a medida Foot Levelers",
            body: "Ortesis Foot Levelers hechas a la medida que apoyan los arcos de los pies y ayudan a mejorar la postura y la alineación desde la base.",
            conditions: [],
          },
          {
            icon: "ultrasound",
            title: "Ultrasonido terapéutico",
            body: "Ondas sonoras de alta frecuencia aplicadas a músculos, tendones y ligamentos lesionados para proporcionar un calor suave y profundo al tejido. Se utiliza como parte de su plan de cuidado cuando está clínicamente indicado.",
            conditions: [],
          },
          {
            icon: "estim",
            title: "Estimulación muscular eléctrica",
            body: "Una corriente eléctrica leve, aplicada mediante electrodos colocados sobre la piel, que estimula los músculos. Se utiliza junto con el tratamiento manual para abordar los espasmos musculares y las molestias como parte de su plan de cuidado.",
            conditions: [],
          },
          {
            icon: "rehab",
            title: "Ejercicio terapéutico y programas de rehabilitación",
            body: "Ejercicios guiados y programas en casa que desarrollan fuerza, flexibilidad y estabilidad, para que el progreso logrado en la consulta se mantenga entre visitas.",
            conditions: [],
          },
        ],
      },
      {
        id: "diagnostics",
        title: "Diagnóstico y evaluación",
        description:
          "Capacidades de diagnóstico en la oficina que apoyan un diagnóstico preciso desde su primera visita.",
        items: [
          {
            icon: "xray",
            title: "Rayos X en sitio",
            body: "Imágenes de rayos X digitales realizadas en la oficina para ayudar a identificar desalineaciones espinales, fracturas y cambios estructurales — útiles en evaluaciones tras un accidente.",
            conditions: [],
          },
          {
            icon: "exam",
            title: "Exámenes físicos",
            body: "Un examen físico y neurológico completo — pruebas ortopédicas, evaluación neurológica, rango de movimiento y pruebas de fuerza — antes de comenzar el tratamiento.",
            conditions: [],
          },
          {
            icon: "mri",
            title: "Interpretación de MRI",
            body: "Revisión e interpretación del MRI de columna, correlacionando los hallazgos de las imágenes con los síntomas clínicos, con reportes para casos médico-legales.",
            conditions: [],
          },
        ],
      },
    ],
    referral: {
      title: "Referencias a especialistas",
      body: "Trabajamos con especialistas para asegurarnos de que reciba la referencia adecuada para sus lesiones — incluidas referencias rápidas para MRI cuando sus síntomas lo requieran.",
    },
    cta: {
      heading: "¿Sufre de dolor o se recupera de un accidente?",
      body: "Programe una cita y le ayudaremos a encontrar un camino hacia el alivio.",
      button: "Programar una Cita",
    },
  },

  autoAccidents: {
    metaTitle: "Quiropráctico para Accidentes de Auto en Clark, NJ | Clark Spine",
    metaDescription:
      "Atención quiropráctica y documentación de las lesiones por accidentes de vehículo motorizado en Clark, NJ — desde la primera visita hasta la resolución del caso.",
    heroEyebrow: "Atención por Lesiones en Accidentes de Auto",
    heroTitle: "Atención quiropráctica para accidentes de auto en Clark, NJ",
    heroSubtitle:
      "Tratamiento quiropráctico y documentación médico-legal completa — desde la primera visita hasta la resolución del caso.",
    urgency: {
      heading: "Por qué importa la atención temprana",
      subtitle:
        "Los síntomas tras una colisión pueden retrasarse. Una evaluación temprana apoya su salud y cualquier reclamación de seguro o legal.",
      items: [
        {
          icon: "clock",
          title: "Los síntomas suelen retrasarse",
          body: "La adrenalina y la inflamación pueden enmascarar el dolor por días. Una evaluación clínica ayuda a identificar lesiones que aún no son evidentes.",
        },
        {
          icon: "document",
          title: "La documentación empieza temprano",
          body: "Un expediente médico oportuno ayuda a establecer la conexión entre el accidente y sus lesiones.",
        },
        {
          icon: "recovery",
          title: "La atención temprana apoya la recuperación",
          body: "Atender las lesiones espinales temprano puede reducir la probabilidad de problemas a largo plazo.",
        },
      ],
    },
    injuries: {
      heading: "Lesiones comunes en accidentes de auto",
      subtitle:
        "Evaluamos y tratamos diversas lesiones que ocurren tras los accidentes de vehículo motorizado.",
      items: [
        {
          icon: "whiplash",
          title: "Latigazo (WAD)",
          body: "Lesión cervical por aceleración–desaceleración — la lesión más común en accidentes de auto.",
        },
        {
          icon: "disc",
          title: "Hernia de disco",
          body: "Hernia de disco traumática en la columna cervical o lumbar por las fuerzas del impacto.",
        },
        {
          icon: "softtissue",
          title: "Lesiones de tejidos blandos",
          body: "Lesiones de músculos, ligamentos y tendones en toda la columna y las extremidades.",
        },
        {
          icon: "nerve",
          title: "Radiculopatía",
          body: "Compresión de la raíz nerviosa que causa dolor irradiado, entumecimiento o debilidad.",
        },
        {
          icon: "headache",
          title: "Dolores de cabeza post-concusión",
          body: "Dolor de cabeza y cuello tras un trauma craneal o desaceleración brusca.",
        },
        {
          icon: "spine",
          title: "Subluxaciones espinales",
          body: "Desalineaciones vertebrales que afectan el movimiento articular tras un trauma.",
        },
        {
          icon: "orthopedic",
          title: "Lesiones ortopédicas",
          body: "Lesiones en rodillas, hombros, brazos, manos y pies por el impacto o al apoyarse durante una colisión.",
        },
        {
          icon: "concussion",
          title: "Concusión",
          body: "Una concusión causada por un golpe en la cabeza o una sacudida brusca puede ser una lesión cerebral traumática (TBI) o una lesión cerebral traumática leve (mTBI). Evaluamos las lesiones de cabeza y cuello y lo referimos al especialista adecuado cuando sea necesario.",
        },
        {
          icon: "anxiety",
          title: "Ansiedad tras un accidente",
          body: "El estrés y la ansiedad después de una colisión son comunes. Los tomamos en cuenta y lo referimos para recibir apoyo cuando corresponde.",
        },
      ],
    },
    process: {
      heading: "Qué esperar como paciente de accidente",
      steps: [
        {
          title: "Programación rápida",
          body: "Llame y lo atenderemos lo antes posible — con frecuencia el mismo día o al día siguiente.",
        },
        {
          title: "Evaluación completa",
          body: "Un examen ortopédico y neurológico completo, incluyendo rayos X en sitio cuando esté clínicamente indicado.",
        },
        {
          title: "Diagnóstico y plan de tratamiento",
          body: "Un diagnóstico preciso y un plan de cuidado enfocado en sus lesiones — con referencias rápidas para MRI y a especialistas cuando sea necesario.",
        },
        {
          title: "Documentación en todo momento",
          body: "Expedientes y reportes médicos completos para su aseguradora, abogado o médico de referencia.",
        },
      ],
    },
    prepare: {
      heading: "Cómo prepararse para su primera visita después de un accidente",
      subtitle: "Algunos pasos prácticos ayudan a la oficina a comenzar su evaluación.",
      items: [
        {
          title: "Traiga su identificación, tarjeta de seguro e imágenes",
          body: "Por favor traiga una identificación válida con foto, su tarjeta de seguro y cualquier imagen (rayos X, MRI) o informes relacionados con su lesión.",
          linkLabel: "Vea qué traer a su cita",
        },
        {
          title: "Complete sus formularios para pacientes en línea",
          body: "Llene en línea los formularios de admisión del consultorio antes de llegar.",
          linkLabel: "Complete sus formularios para pacientes",
        },
        {
          title: "Revise su cobertura",
          body: "La práctica trabaja con casos de lesiones personales. La cobertura, los beneficios y la responsabilidad del paciente varían según el plan, así que confirme su cobertura antes del tratamiento.",
          linkLabel: "Seguros y opciones de pago",
        },
      ],
      confirm:
        "Cada caso de accidente es diferente. Llame a la oficina al {phone} antes de su primera cita para confirmar lo que la oficina necesita para su caso específico.",
    },
    legal: {
      heading: "Documentación para su caso",
      body: "La práctica ha atendido a pacientes de accidentes de auto y a la comunidad legal de Nueva Jersey por más de tres décadas, y entiende lo que las aseguradoras, los abogados y los médicos de referencia necesitan de un proveedor tratante.",
      items: [
        "Reportes de evaluación inicial de lesiones",
        "Reportes médicos narrativos",
        "Reportes de interpretación y datación de MRI",
        "Testimonio como perito y en tribunales",
        "Reportes de progreso y estado final",
      ],
      credentialsLink: "La formación del Dr. Garabo en trauma e imágenes",
    },
    cta: {
      heading: "¿Estuvo en un accidente?",
      body: "Programe una cita para una evaluación rápida.",
      button: "Programar una Cita",
    },
  },

  // Centro del Paciente: un centro de preparación para la visita. Las citas y los
  // formularios para pacientes los proporciona Aloha (ver /schedule y
  // /patient-forms); el contenido de seguros se conserva. Ver UNVERIFIED.md.
  patientCenter: {
    metaTitle: "Centro del Paciente",
    metaDescription:
      "Prepárese para su visita a Clark Spine and Pain Relief: programe una cita, complete sus formularios para pacientes en línea y revise qué traer y la información del seguro.",
    heroEyebrow: "Centro del Paciente",
    heroTitle: "Prepárese para su visita",
    heroSubtitle:
      "Programe su cita, complete sus formularios para pacientes en línea y encuentre lo que necesita saber antes de llegar.",

    actions: {
      eyebrow: "Antes de su visita",
      heading: "Dos pasos para prepararse",
      schedule: {
        title: "Programe una cita",
        body: "Elija un horario de cita en línea o llame al consultorio y nuestro equipo le ayudará.",
        button: "Programar una Cita",
      },
      forms: {
        title: "Complete sus formularios para pacientes",
        body: "Llene en línea los formularios de admisión del consultorio antes de llegar.",
        button: "Completar Formularios",
      },
    },

    bring: {
      eyebrow: "Qué traer",
      heading: "Traiga lo siguiente a su cita",
      body: "Después de completar sus formularios para pacientes en línea, por favor traiga:",
      items: [
        "Una identificación válida con foto",
        "Su tarjeta de seguro",
        "Cualquier imagen (rayos X, MRI) o informes relacionados con su condición",
      ],
    },

    insurance: {
      eyebrow: "Información del seguro",
      heading: "Comprenda su cobertura",
      intro:
        "Clark Spine and Pain Relief acepta Medicare, UnitedHealthcare, Horizon Blue Cross Blue Shield de Nueva Jersey (incluidos los planes OMNIA), los planes Inner Circle de Hackensack Meridian Health, Aetna y Aetna Medicare. La cobertura, los beneficios, las referencias, los deducibles, los copagos y la responsabilidad del paciente varían según el plan.",
      intro2:
        "También trabajamos con casos de lesiones personales y ofrecemos opciones de pago para pacientes sin seguro o con seguro insuficiente. Comuníquese con su proveedor de seguro o con nuestra oficina antes del tratamiento para confirmar sus beneficios y cobertura individuales.",
      plansLabel: "Planes y Redes de Seguro",
      optionsLabel: "Cobertura y Opciones de Pago Adicionales",
      verifyNote:
        "La participación y los beneficios del seguro pueden variar según el plan individual. Comuníquese con su proveedor de seguro o con nuestra oficina para confirmar la cobertura antes de su cita.",
      providers: [
        { id: "medicare", name: "Medicare", note: "" },
        { id: "unitedhealthcare", name: "UnitedHealthcare", note: "" },
        {
          id: "horizon-bcbs-nj",
          name: "Horizon BC/BS NJ / OMNIA",
          note: "Proveedor Nivel 1",
        },
        { id: "hackensack-meridian", name: "Hackensack Meridian", note: "Inner Circle" },
        { id: "aetna", name: "Aetna", note: "" },
        { id: "aetna-medicare", name: "Aetna Medicare", note: "" },
        { id: "personal-injury", name: "Lesiones Personales", note: "" },
        {
          id: "uninsured",
          name: "Pacientes sin Seguro o con Seguro Insuficiente",
          note: "",
        },
        { id: "payment-plans", name: "Planes de Pago", note: "" },
      ],
    },

    faq: {
      eyebrow: "Preguntas Frecuentes",
      heading: "Preguntas comunes",
      items: [
        {
          question: "¿Qué debo traer a mi primera cita?",
          answer:
            "Por favor complete sus formularios para pacientes en línea antes de su visita y traiga una identificación válida con foto, su tarjeta de seguro y cualquier imagen (rayos X, MRI) o informes relacionados con su condición.",
        },
        {
          question: "¿Aceptan mi seguro?",
          answer:
            "Aceptamos Medicare, UnitedHealthcare, Aetna y Aetna Medicare. Somos un proveedor de Nivel 1 de Horizon BC/BS de NJ, incluidos los planes OMNIA, y proveedor “Inner Circle” para empleados de Hackensack Meridian. La participación del plan y los beneficios individuales pueden variar, así que llámenos al (908) 497-9440 para verificar su plan específico.",
        },
        {
          question: "¿Cuánto duran los planes de tratamiento?",
          answer:
            "Abogamos por planes de tratamiento enfocados a corto plazo diseñados para brindarle alivio y corrección de manera eficiente. La duración del cuidado y su progreso dependen de su condición y de cómo responda al tratamiento; después de su examen le explicamos qué esperar.",
        },
        {
          question: "¿Cómo completo mis formularios para pacientes?",
          answer:
            "Abra la página de Formularios para Pacientes en este sitio web y complete en línea los formularios de admisión del consultorio antes de su cita. El formulario se muestra actualmente en inglés; si necesita ayuda, llame al consultorio al (908) 497-9440.",
        },
        {
          question: "¿Puedo completar los formularios en mi teléfono?",
          answer:
            "Sí. Los formularios para pacientes se abren en su navegador web, así que puede completarlos en un teléfono, una tableta o una computadora.",
        },
      ],
    },

    cta: {
      heading: "¿Necesita ayuda antes de su visita?",
      body: "Comuníquese con el consultorio si tiene preguntas sobre citas, formularios para pacientes, seguros o cómo prepararse para su cita.",
      contactButton: "Contactar al consultorio",
      appointmentButton: "Programar una Cita",
    },
  },

  contact: {
    metaTitle: "Contacto",
    metaDescription:
      "Contacte a Clark Spine and Pain Relief en Clark, Nueva Jersey. Llame al (908) 497-9440, envíenos un mensaje o programe una cita en línea.",
    heroEyebrow: "Contacto",
    heroTitle: "Visite o contacte nuestra oficina",
    heroSubtitle:
      "¿Tiene una pregunta, necesita indicaciones o desea programar una cita? Comuníquese con Clark Spine and Pain Relief y nuestro equipo estará encantado de ayudarle.",
    methods: {
      eyebrow: "Comuníquese",
      heading: "¿Cómo podemos ayudarle?",
      description:
        "Comuníquese con el consultorio de la manera que le resulte más conveniente.",
      call: {
        title: "Llame al consultorio",
        body: "Hable con nuestro equipo sobre citas, seguros o su visita.",
      },
      schedule: {
        title: "Programe en línea",
        body: "Elija un horario de cita con nuestro programador en línea.",
        action: "Programar una cita",
      },
      message: {
        title: "Envíe un mensaje",
        body: "Envíe una pregunta al consultorio y nuestro equipo le dará seguimiento.",
        action: "Escríbanos",
      },
    },
    visit: {
      eyebrow: "Visítenos",
      heading: "Visite el consultorio",
      description:
        "Nuestro consultorio está en Marcus Plaza, en Westfield Avenue, en Clark, Nueva Jersey.",
    },
    hoursHeading: "Horario de oficina",
    hoursNote:
      "Las visitas de martes, jueves y sábado son solo con cita — llame para programarla. Llame para confirmar el horario de días feriados o disponibilidad el mismo día.",
    phoneLabel: "Teléfono",
    faxLabel: "Fax",
    addressLabel: "Dirección",
    directions: "Cómo llegar",
    location: {
      mapTitle: "Mapa que muestra Clark Spine and Pain Relief en Clark, Nueva Jersey",
    },
    findingHeading: "Cómo encontrar nuestra oficina",
    findingIntro:
      "Use estas fotos para identificar la plaza y la entrada de la oficina al llegar.",
    buildingLabel: "Marcus Plaza",
    doorLabel: "Entrada de la oficina",
    buildingHint: "Busque el letrero de la plaza junto al sendero.",
    doorHint: "Entre por la puerta marcada Garabo Chiropractic.",
    parkingNote: "Hay estacionamiento adicional detrás del edificio.",
    buildingImageAlt:
      "Letrero de Marcus Plaza y sendero que conduce a Clark Spine and Pain Relief",
    doorImageAlt: "Puerta de entrada a la oficina de Clark Spine and Pain Relief",
    buildingCaption: "Busque la entrada de Marcus Plaza",
    doorCaption: "Entrada de la oficina",
    openPhoto: "Abrir foto",
    lightbox: {
      previous: "Imagen anterior",
      next: "Imagen siguiente",
      close: "Cerrar visor de imágenes",
      counter: "Imagen {current} de {total}",
      dialogLabel: "Fotos de la ubicación del consultorio",
    },
    chatNote:
      "También puede enviar un mensaje al consultorio con el botón de chat de este sitio web. Un miembro del equipo le responderá por mensaje de texto. El chat se muestra actualmente en inglés.",
  },

  contactForm: {
    heading: "Envíenos un mensaje",
    eyebrow: "Escríbanos",
    callHint: "¿Prefiere hablar con alguien?",
    intro:
      "¿Tiene preguntas sobre nuestros servicios, su seguro o su visita? Envíe un mensaje al consultorio y nuestro equipo le dará seguimiento.",
    scheduleHint: "¿Desea programar una visita?",
    scheduleLink: "Programe una cita en línea",
    emergencyNotice:
      "No use este formulario para emergencias médicas ni para compartir detalles médicos sensibles. Si es una emergencia, llame al 911. Enviar este formulario no crea una relación médico–paciente.",
    form: {
      requiredHint: "Los campos obligatorios están marcados con un asterisco (*).",
      optional: "opcional",
      firstName: "Nombre",
      lastName: "Apellido",
      email: "Correo electrónico",
      phone: "Número de teléfono",
      subject: "Asunto",
      message: "Mensaje",
      messageHint: "Cuéntenos brevemente cómo podemos ayudar.",
      submit: "Enviar mensaje",
      submitting: "Enviando…",
      privacyNote: "Usamos su información únicamente para responder a su mensaje.",
      turnstileLabel: "Verificación de seguridad",
      unavailableTitle: "Los mensajes en línea no están disponibles temporalmente",
      unavailableBody:
        "Por favor llame a la oficina al {phone} durante el horario de atención. También puede programar una cita en línea.",
      errorSummaryTitle: "Por favor revise el formulario",
      errors: {
        required: "Este campo es obligatorio.",
        invalidName: "Ingrese un nombre válido (letras, espacios, guiones, apóstrofos).",
        invalidEmail: "Ingrese una dirección de correo válida.",
        phoneRequired: "El número de teléfono es obligatorio.",
        phoneLength: "Ingrese un número de teléfono válido de 10 dígitos.",
        phoneInvalid: "El número de teléfono solo puede contener dígitos.",
        tooLong: "Este valor es demasiado largo.",
        messageTooShort: "Ingrese al menos 10 caracteres.",
        captcha: "Por favor complete la verificación de seguridad.",
        verificationUnavailable:
          "La verificación de seguridad no se pudo cargar. Actualice la página e inténtelo de nuevo, o llame a la oficina al {phone}.",
        rateLimit: "Espere {seconds} segundos antes de intentar de nuevo.",
        server: "Algo salió mal de nuestro lado. Intente de nuevo o llámenos.",
        network:
          "No pudimos conectar con el servidor. Verifique su conexión e intente de nuevo.",
        unavailable:
          "Los mensajes en línea no están disponibles temporalmente. Intente más tarde o llame a la oficina al {phone}.",
        inProgress:
          "Su mensaje ya se está enviando. Espere un momento antes de intentar de nuevo.",
      },
    },
    success: {
      title: "Gracias — su mensaje fue enviado",
      body: "Nuestro equipo le dará seguimiento. También es posible que reciba un correo de confirmación.",
      sendAnother: "Enviar otro mensaje",
    },
  },

  schedule: {
    metaTitle: "Programar una Cita",
    metaDescription:
      "Programe una cita con Clark Spine and Pain Relief en Clark, Nueva Jersey en línea, o llame al (908) 497-9440.",
    heroEyebrow: "Citas en línea",
    heroTitle: "Programe una cita",
    heroSubtitle:
      "Elija un horario de cita en línea o llame al consultorio y nuestro equipo le ayudará.",
    emergencyNotice:
      "No use la programación en línea para emergencias médicas. Si se trata de una emergencia, llame al 911 o acuda a la sala de emergencias más cercana.",
    languageNote:
      "La herramienta de citas en línea se muestra actualmente en inglés. Si prefiere ayuda en español, llame al consultorio al (908) 497-9440.",
    phoneHeading: "¿Prefiere llamar?",
    phoneBody:
      "Llame al consultorio para programar su cita por teléfono o si necesita ayuda con la programación en línea.",
    noscript:
      "La programación en línea requiere JavaScript. Active JavaScript o llame al consultorio para programar su cita.",
    embed: {
      region: "Programador de citas en línea",
      loading: "Cargando el programador de citas…",
      failedTitle: "No se pudo cargar el programador de citas",
      failedBody:
        "Inténtelo de nuevo más tarde o llame al consultorio para programar su cita.",
      call: "Llamar al",
    },
  },

  patientForms: {
    metaTitle: "Formularios para Pacientes",
    metaDescription:
      "Complete en línea sus formularios de admisión para Clark Spine and Pain Relief antes de su visita.",
    heroEyebrow: "Centro del Paciente",
    heroTitle: "Formularios para pacientes",
    heroSubtitle:
      "Complete en línea los formularios de admisión del consultorio antes de su cita.",
    languageNote:
      "El formulario de admisión en línea se muestra actualmente en inglés. Si necesita ayuda en español, llame al consultorio al (908) 497-9440.",
    phoneHeading: "¿Necesita ayuda con sus formularios?",
    phoneBody:
      "Llame al consultorio si tiene preguntas o dificultades para completar el formulario.",
    noscript:
      "El formulario para pacientes en línea requiere JavaScript. Active JavaScript o llame al consultorio para recibir ayuda con sus formularios.",
    embed: {
      region: "Formulario de admisión en línea",
      loading: "Cargando el formulario de admisión…",
      failedTitle: "No se pudo cargar el formulario de admisión",
      failedBody:
        "Inténtelo de nuevo más tarde o llame al consultorio para recibir ayuda con sus formularios.",
      call: "Llamar al",
    },
  },

  privacy: {
    navLabel: "Política de Privacidad",
    metaTitle: "Política de Privacidad",
    metaDescription:
      "Cómo Clark Spine and Pain Relief maneja la información que usted proporciona a través de este sitio web, su formulario de contacto y sus herramientas de citas, formularios para pacientes y chat.",
    title: "Política de Privacidad",
    lastUpdatedLabel: "Estado",
    lastUpdated:
      "Borrador pendiente de aprobación por la práctica. Se agregará una fecha de vigencia una vez que la política sea aprobada.",
    intro:
      "Esta Política de Privacidad explica cómo Clark Spine and Pain Relief maneja la información que usted proporciona a través de este sitio web. Se aplica únicamente a este sitio web y no reemplaza el Aviso de Prácticas de Privacidad que la práctica entrega a sus pacientes.",
    sections: [
      {
        heading: "Información que recopilamos",
        body: [
          "Cuando usa el formulario de contacto de este sitio web, recopilamos la información que usted decide enviar: su nombre, dirección de correo electrónico, número de teléfono, un asunto y su mensaje.",
          "Este sitio web no recibe ni almacena la información que usted ingresa en las herramientas de citas, formularios para pacientes o chat que se describen a continuación.",
          "Cuando usted visita este sitio web, nuestro proveedor de alojamiento recopila estadísticas de uso anónimas, como se describe más abajo en “Analítica del sitio web”.",
          "Por favor, no comparta información médica sensible ni detalles de una emergencia médica a través del formulario de contacto ni del chat del sitio web.",
        ],
      },
      {
        heading: "Citas en línea, formularios para pacientes y chat",
        body: [
          "La programación de citas en línea, el formulario de admisión en línea y el chat del sitio web son proporcionados por Aloha (Review Wave), un servicio externo que utiliza la práctica. La información que usted ingresa en estas herramientas se envía a ese proveedor para la práctica.",
          "Los términos y la política de privacidad del propio proveedor también se aplican a la información que usted ingresa en estas herramientas. Estas herramientas pueden guardar información limitada en su navegador, por ejemplo, para conservar su progreso en el programador de citas.",
          "Si envía un mensaje por el chat, la oficina puede responderle por mensaje de texto.",
        ],
      },
      {
        heading: "Cómo usamos su información",
        body: [
          "Usamos los mensajes del formulario de contacto únicamente para responderle. La práctica usa la información que usted proporciona mediante las herramientas de citas, formularios para pacientes y chat para programar citas, preparar su visita y responder a sus preguntas.",
          "No vendemos su información ni la usamos para publicidad.",
        ],
      },
      {
        heading: "Proveedores de servicios del formulario de contacto",
        body: [
          "Usamos servicios externos de confianza para operar el formulario de contacto: un proveedor de entrega de correo para enviar su mensaje a la oficina, un servicio de seguridad para ayudar a prevenir el abuso automatizado y un servicio de límite de solicitudes para proteger el formulario. Estos proveedores procesan información técnica limitada en nuestro nombre.",
        ],
      },
      {
        heading: "Analítica del sitio web",
        body: [
          "Este sitio web utiliza Vercel Web Analytics y Vercel Speed Insights, proporcionados por nuestro proveedor de alojamiento, para entender cómo se usa el sitio y con qué rapidez cargan sus páginas.",
          "Estos servicios recopilan información agregada, como las páginas visitadas, el sitio web desde el que usted llegó, el país desde el que nos visita, su tipo de dispositivo, navegador y sistema operativo, y los tiempos de carga de las páginas. No utilizan cookies y no se usan para identificarle personalmente.",
          "No registran lo que usted escribe en el formulario de contacto ni en las herramientas de citas, formularios para pacientes o chat.",
        ],
      },
      {
        heading: "Retención de datos",
        body: [
          "Los mensajes del formulario de contacto son conservados por la oficina solo durante el tiempo necesario para responder y gestionar su solicitud.",
        ],
      },
      {
        heading: "Contacto",
        body: [
          "Para preguntas sobre esta política o sobre la información que proporcionó a través de este sitio web, llame a la oficina al (908) 497-9440 o escriba a office@clarkspine.com.",
        ],
      },
    ],
  },

  notFound: {
    title: "Página no encontrada",
    body: "Lo sentimos, no pudimos encontrar la página que buscaba.",
    cta: "Ir a la página de inicio",
    help: "¿Necesita ayuda? Llame al consultorio al {phone} o visite una de estas páginas:",
    linksLabel: "Páginas útiles",
  },
};

export default es;
