export type TeamMember = {
  slug: string;
  initials: string;
  img: string;
  alt: string;
  badge: string;
  name: string;
  role: string;
  tech: {
    bio: string;
    experience?: { company: string; role: string; period: string; description: string }[];
    education?: { institution: string; degree: string; period: string }[];
    stats: { value: string; label: string }[];
    skills: string[];
    libraries?: { category: string; items: string[] }[];
    tools: string[];
  };
  biz: {
    bio: string;
    cards: { icon: string; title: string; desc: string }[];
  };
};

export const teamData: TeamMember[] = [
  {
    slug: "manuel",
    initials: "MD",
    img: "/BM-imagenes/BM_Team/manuel_ia_fondo_blanco.png",
    alt: "Foto de Manuel Díaz",
    badge: "Fundador",
    name: "Manuel Díaz",
    role: "Full Stack Developer & IA",
    tech: {
      bio: "Arquitecto principal de Krona y líder técnico del equipo. Diseñó la infraestructura del monorepo Turborepo, la API REST en NestJS y la integración de modelos de lenguaje con LangChain y LangGraph. Con experiencia en banca y fintech, construye sistemas confiables, auditables y escalables.",
      experience: [
        {
          company: "Scotiabank",
          role: "Ingeniero de Datos Senior",
          period: "Actualidad",
          description: "Área MIS AML BRM, diseñando y manteniendo procesos de datos para la prevención de lavado de activos y la gestión de riesgo del banco.",
        },
        {
          company: "BMCodeLab",
          role: "Full Stack Developer & IA · Fundador",
          period: "Actualidad",
          description: "Desarrollo de productos propios como Krona y Posteate, liderando la arquitectura, el backend y la integración de IA de ambos proyectos.",
        },
      ],
      education: [
        {
          institution: "Duoc UC",
          degree: "Ingenieria Informatica Especialización en Ciencia de Datos",
          period: "2021 - 2025",
        },
      ],
      stats: [
        { value: "3+", label: "años experiencia" },
        { value: "3", label: "productos en producción" },
        { value: "FullStack + IA", label: "especialidad" },
      ],
      skills: [
        "NestJS", "React", "Next.js", "TypeScript", "Python",
        "FastAPI", "LangChain", "LangGraph", "React Native",
      ],
      libraries: [
        {
          category: "Full Stack (TypeScript)",
          items: ["Axios", "Zod", "TanStack Query", "Day.js"],
        },
        {
          category: "Ciencia de Datos (Python)",
          items: ["Pandas", "NumPy", "Matplotlib"],
        },
        {
          category: "IA & Machine Learning",
          items: ["TensorFlow", "Scikit-learn", "PyTorch"],
        },
        {
          category: "Otros",
          items: ["GraphQL", "LangChain", "LangGraph", "Socket.IO"],
        },
      ],
      tools: [
        "PostgreSQL", "Docker", "Render", "Vercel", "Prisma",
        "TensorFlow", "ChromaDB", "Turborepo", "GitHub Actions",
        "SQL Server", "PowerShell", "Claude Code", "Codex", "Cursor",
      ],
    },
    biz: {
      bio: "Manuel combina dos mundos: el rigor de la banca y la ejecución ágil de un fundador. En Scotiabank trabaja con datos y procesos donde un error se traduce en riesgo real para el banco y sus clientes; en BMCodeLab aplica esa misma disciplina para lanzar y escalar productos digitales propios. Esa doble mirada — control y velocidad — es la que trae a cada proyecto.",
      cards: [
        {
          icon: "shield-check",
          title: "Banca y cumplimiento (Scotiabank)",
          desc: "En el área MIS AML BRM participa en procesos de onboarding, offboarding, KYC, cash control, FCC y DDM. Trabajar con esa exigencia le dio una vara alta para validar datos, documentar procesos y anticipar riesgos antes de que se conviertan en un problema.",
        },
        {
          icon: "rocket",
          title: "SaaS de punta a punta (Krona y Posteate)",
          desc: "En BMCodeLab diseñó la arquitectura, lidera el equipo y programa backend y frontend de Krona y Posteate, dos marketplaces de servicios. No delega ninguna etapa: desde la base de datos hasta la pantalla que ve el usuario final pasa por sus manos.",
        },
        {
          icon: "brain",
          title: "Visión de negocio, no solo código",
          desc: "Además de construir el software, define el modelo de negocio de cada producto: cómo se monetiza, quién es el cliente y qué problema resuelve. Esa mezcla de criterio técnico y comercial evita construir features que nadie necesita.",
        },
      ],
    },
  },
  {
    slug: "bastian",
    initials: "BM",
    img: "/BM-imagenes/BM_Team/bastian_ai_fondo_blanco.png",
    alt: "Foto de Bastián Madrid",
    badge: "Fundador",
    name: "Bastián Madrid",
    role: "Full Stack Developer & IA",
    tech: {
      bio: "Ingeniero en Informática con mención en Ciencia de Datos. Desarrolla aplicaciones web completas y procesos de datos en Python, con experiencia en banca y fintech. En BMCodeLab participa en Krona y Posteate, desde el modelo de datos y las APIs hasta la interfaz.",
      experience: [
        {
          company: "BCI",
          role: "Desarrollador Python · Área de Riesgo",
          period: "Junio 2026 - Actualidad",
          description: "Migración de una plataforma interna de reportes desde PHP a Python con FastAPI, HTMX y Alpine.js, hoy en producción y usada por varios equipos. Trabaja en equipo migrando módulos, corrigiendo errores heredados y mejorando rendimiento y diseño, con acceso por roles, procesamiento de datos con Pandas sobre Oracle, reportes Power BI y descargas en Excel. También desarrolla el módulo de flujo de caja integrado a la plataforma."
        },
        {
          company: "BMCodeLab",
          role: "Full Stack Developer · Fundador",
          period: "2025 - Actualidad",
          description: "Desarrollo de productos propios y del sitio corporativo: interfaces y endpoints de Krona con Next.js y NestJS, y modelo de datos, formulario de publicación y endpoints en Go para Posteate."
        },
        {
          company: "Trantor Fintech",
          role: "Desarrollador Full Stack y Datos",
          period: "Abril 2025 - Septiembre 2025",
          description: "Desarrollo y mantención de una plataforma interna con Flask y JavaScript. Construcción de procesos ETL en Python con web scraping y APIs, carga en MongoDB y despliegue con Docker y Dokku."
        },
        {
          company: "Empresas Ariztía",
          role: "Desarrollador C#",
          period: "Mayo 2023 - Julio 2023",
          description: "Desarrollo de una aplicación web para gestionar información operacional interna, en conjunto con el equipo de TI y validando las funcionalidades con los usuarios."
        }
      ],
      education: [
        {
          institution: "Duoc UC",
          degree: "Ingeniería en Informática · Mención en Ciencia de Datos",
          period: "2021 - 2025"
        }
      ],
      stats: [
        {
          value: "Desde 2023",
          label: "desarrollando software"
        },
        {
          value: "2",
          label: "startups en desarrollo"
        },
        {
          value: "Python + Full Stack",
          label: "especialidad"
        }
      ],
      skills: [
        "Python",
        "TypeScript",
        "JavaScript",
        "SQL",
        "Go",
        "C#",
        "FastAPI",
        "Flask",
        "Django",
        "NestJS",
        "Next.js",
        "React",
        "React Native"
      ],
      libraries: [
        {
          category: "Datos",
          items: [
            "Pandas",
            "NumPy",
            "BeautifulSoup"
          ]
        },
        {
          category: "Backend",
          items: [
            "Alembic",
            "Gin",
            "Prisma"
          ]
        },
        {
          category: "Frontend",
          items: [
            "HTMX",
            "Alpine.js",
            "Tailwind CSS"
          ]
        }
      ],
      tools: [
        "Oracle",
        "PostgreSQL",
        "MongoDB",
        "Power BI",
        "Docker",
        "Dokku",
        "Git",
        "GitHub",
        "uv",
        "Neon",
        "Vercel"
      ]
    },
    biz: {
      bio: "Bastián moderniza sistemas y ordena datos para que los equipos trabajen mejor. Su experiencia en banca y fintech le permite entender procesos con varios usuarios, roles y controles, y llevarlos a herramientas claras de usar.",
      cards: [
        {
          icon: "layers",
          title: "Modernización de sistemas",
          desc: "Lleva plataformas antiguas a tecnologías actuales módulo a módulo, corrigiendo errores heredados y mejorando velocidad y diseño."
        },
        {
          icon: "database",
          title: "Datos listos para usar",
          desc: "Reúne y procesa información de distintas fuentes para convertirla en reportes, consultas y archivos que tu equipo puede aprovechar."
        },
        {
          icon: "users",
          title: "Procesos con varios roles",
          desc: "Construye flujos donde cada persona ve y hace lo que le corresponde: ingresar, revisar, aprobar y consultar."
        }
      ]
    },
  },
  {
    slug: "cristian",
    initials: "CS",
    img: "/BM-imagenes/BM_Team/sanma_ia_fondo_blanco.png",
    alt: "Foto de Cristian San Martín",
    badge: "Cofundador",
    name: "Cristian San Martín",
    role: "Full Stack Developer",
    tech: {
      bio: "Desarrollador full stack con fuerte base en backend. Especialista en construir APIs robustas, modelar bases de datos relacionales y automatizar flujos de trabajo con lógica de negocio compleja.",
      stats: [
        { value: "3+", label: "años experiencia" },
        { value: "Backend", label: "especialidad" },
        { value: "APIs", label: "REST & integradas" },
      ],
      skills: [
        "Java", "Python", "TypeScript", "NestJS",
        "Spring Boot", "React", "Node.js",
      ],
      tools: [
        "PostgreSQL", "MySQL", "Docker", "Render",
        "Prisma", "Vercel", "Git", "DBeaver",
      ],
    },
    biz: {
      bio: "Cristian es el motor silencioso que hace que todo funcione por dentro. Si el sistema falla a las 2am, él ya lo solucionó antes de que lo notes.",
      cards: [
        {
          icon: "server",
          title: "Backend sólido y confiable",
          desc: "Construye la lógica que procesa pedidos, pagos, usuarios y datos — sin que el sistema se caiga en los momentos importantes.",
        },
        {
          icon: "database",
          title: "Datos bien organizados",
          desc: "Un buen modelo de datos evita dolores de cabeza futuros. Cristian diseña la base para que agregar nuevas funcionalidades sea fácil, no un caos.",
        },
        {
          icon: "clock",
          title: "Entregas consistentes",
          desc: "Metódico y preciso. Sus estimaciones son reales y su código pasa los tests. Menos sorpresas desagradables en producción.",
        },
      ],
    },
  },
  
{
  slug: "byron",
  initials: "BS",
  img: "/BM-imagenes/BM_Team/byron_fondo_blanco.png",
  alt: "Foto de Byron Santis Salgado",
  badge: "Cofundandor Tardio",
  name: "Oliver Santis",
  role: "Full Stack Developer & Soporte TI",
  tech: {
    bio: "Ingeniero en Informática apasionado por la tecnología, el aprendizaje continuo y la mejora constante. Me destaco por mi compromiso, responsabilidad y dedicación al trabajo. Disfruto resolver problemas, trabajar en equipo y aportar soluciones que marquen la diferencia. Siempre estoy buscando nuevos desafíos que me permitan crecer personal y profesionalmente.",
    experience: [
      {
        company: "Banco Itaú",
        role: "Programador Front End (Práctica profesional)",
        period: "Diciembre 2022 - Febrero 2023",
        description: "Desarrollé aplicaciones web responsivas aplicando buenas prácticas con HTML5, CSS3, JavaScript, TypeScript y el framework React + Vite.",
      },
      {
        company: "Freelancer",
        role: "Programador Full Stack",
        period: "Junio 2023 - 2025",
        description: "Diseñé y desarrollé soluciones web y móviles para pequeñas empresas, utilizando distintas tecnologías para apoyar su crecimiento y digitalización.",
      },
      {
        company: "Colegio San Manuel",
        role: "Soporte Técnico",
        period: "Diciembre 2024 - Marzo 2025",
        description: "Brindé soporte técnico para equipos: diagnóstico, configuración, instalación de software y mantenimiento general.",
      },
      {
        company: "The Legal Industry",
        role: "Programador Full Stack",
        period: "Octubre 2025 - Junio 2026",
        description: "Desarrollé con mi equipo un buscador con inteligencia artificial utilizando Java, JavaScript, Node.js, React y Vite, orientado al sector legal para la búsqueda y registro de firmas de abogados. Integré OpenAI para funcionalidades inteligentes y AWS para bases de datos y despliegue en la nube.",
      },
    ],
    education: [
      {
        institution: "Duoc UC",
        degree: "Ingeniería en Informática · Certificado en Calidad de Software",
        period: "Marzo 2019 - Diciembre 2022",
      },
    ],
    stats: [
      { value: "3+", label: "años experiencia" },
      { value: "4", label: "experiencias laborales" },
      { value: "FullStack", label: "especialidad" },
    ],
    skills: [
      "HTML",
      "JavaScript",
      "TypeScript",
      "Python",
      "Java",
      "PHP",
      "Django",
      "Vite",
      "Next.js",
      "Vue",
      "React",
      "AWS",
      "Git",
      "API REST",
      "Visual Studio Code",
      "Antigravity",
      "Postman",
      "Jest",
      "Microsoft Office",
      "SQL Server",
      "SQLite",
      "MongoDB",
      "MySQL",
      "Firebase",
      "Express.js",
      "Node.js",
      "Endpoints",
    ],
    libraries: [
      {
        category: "Lenguajes de programación",
        items: [
          "HTML",
          "JavaScript",
          "TypeScript",
          "Python",
          "Java",
          "PHP",
        ],
      },
      {
        category: "Frameworks",
        items: [
          "Django",
          "Vite",
          "Next.js",
          "Vue",
          "React",
        ],
      },
      {
        category: "Desarrollo y herramientas",
        items: [
          "Node.js",
          "Express.js",
          "API REST",
          "Endpoints",
          "Git",
          "Visual Studio Code",
          "Antigravity",
          "Postman",
          "Jest",
        ],
      },
      {
        category: "Bases de datos y servicios",
        items: [
          "SQL Server",
          "SQLite",
          "MongoDB",
          "MySQL",
          "Firebase",
          "AWS",
        ],
      },
      {
        category: "Diseño y estilos",
        items: [
          "HTML",
          "CSS",
        ],
      },
    ],
    tools: [
      "React",
      "AWS",
      "Git",
      "Visual Studio Code",
      "Antigravity",
      "Postman",
      "Jest",
      "Microsoft Office",
      "SQL Server",
      "SQLite",
      "MongoDB",
      "MySQL",
      "Firebase",
      "Express.js",
      "Node.js",
    ],
  },
  biz: {
    bio: "Byron Santis Salgado es Ingeniero en Informática apasionado por la tecnología y el desarrollo web. Su enfoque está en crear páginas web personalizadas, adaptadas a las necesidades, objetivos e identidad de cada proyecto, buscando entregar soluciones funcionales, modernas y con una buena experiencia de usuario.",
    cards: [
      {
        icon: "code",
        title: "Páginas web personalizadas",
        desc: "Desarrollo de sitios web a medida, diseñados según las necesidades de cada proyecto, con una identidad visual propia y una estructura pensada para presentar tu negocio, servicio o marca de manera profesional.",
      },
      {
        icon: "rocket",
        title: "Desarrollo web moderno",
        desc: "Uso de tecnologías como React, Next.js, JavaScript, TypeScript y CSS para construir experiencias web modernas, responsivas y adaptadas a distintos dispositivos.",
      },
      {
        icon: "target",
        title: "Soluciones a medida",
        desc: "Cada proyecto tiene objetivos diferentes. Por eso, el desarrollo se enfoca en crear soluciones personalizadas, cuidando los detalles visuales, la funcionalidad y las necesidades específicas de cada cliente.",
      },
    ],
  },
},

];

export const teamSlugs = teamData.map((m) => m.slug);

export function getMemberBySlug(slug: string): TeamMember | undefined {
  return teamData.find((m) => m.slug === slug);
}