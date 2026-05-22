/**
 * data.js — Constantes y datos estáticos del juego
 * Misterio en Villa Oscura — Demo Académico
 *
 * Define los tres conjuntos base del motor de teoría de conjuntos:
 *   S = SOSPECHOSOS, A = ARMAS, L = CUARTOS_DEF
 * y las aristas del grafo G = (CUARTOS_DEF, CONEXIONES).
 */

const SOSPECHOSOS = [
  { id: 'coronel',   name: 'Coronel Mostaza', color: '#c9a84c' },
  { id: 'señorita',  name: 'Srta. Escarlata',  color: '#c43c3c' },
  { id: 'profesor',  name: 'Prof. Ciruela',    color: '#7a5ab0' },
  { id: 'señora',    name: 'Sra. Pavorreal',   color: '#2a7a7a' },
  { id: 'reverendo', name: 'Rev. Verde',        color: '#3d8a55' },
  { id: 'blanca',    name: 'Srta. Blanca',     color: '#d0ccc0' },
];

const ARMAS = [
  { id: 'candelabro', name: 'Candelabro' },
  { id: 'cuchillo',   name: 'Cuchillo' },
  { id: 'cañeria',    name: 'Cañería de plomo' },
  { id: 'revolver',   name: 'Revólver' },
  { id: 'cuerda',     name: 'Cuerda' },
  { id: 'llave',      name: 'Llave inglesa' },
];

/**
 * Cuartos del grafo de la mansión.
 * x, y: posición relativa [0,1] sobre el canvas (se multiplica por W y H).
 * color: color base para el degradado radial del cuarto en el tablero.
 */
const CUARTOS_DEF = [
  { id: 'cocina',     name: 'Cocina',          x: 0.12, y: 0.15, color: '#3a2a1a' },
  { id: 'ballroom',   name: 'Salón de baile',   x: 0.38, y: 0.12, color: '#1a2a3a' },
  { id: 'conserv',    name: 'Conservatorio',   x: 0.70, y: 0.15, color: '#1a3a2a' },
  { id: 'billar',     name: 'Sala de billar',  x: 0.82, y: 0.45, color: '#2a1a3a' },
  { id: 'biblioteca', name: 'Biblioteca',      x: 0.65, y: 0.78, color: '#3a1a1a' },
  { id: 'estudio',    name: 'Estudio',         x: 0.38, y: 0.83, color: '#1a2a1a' },
  { id: 'sala',       name: 'Sala principal',  x: 0.12, y: 0.75, color: '#3a2a0a' },
  { id: 'comedor',    name: 'Comedor',         x: 0.12, y: 0.45, color: '#1a3a3a' },
];

/**
 * PISTAS PASIVAS POR CUARTO
 * Cada cuarto contiene 2 proposiciones condicionales.
 * Al entrar, el motor evalúa cada una contra la solución real
 * y genera su valor de verdad + traducción a fórmula lógica.
 *
 * Estructura de cada pista:
 *   texto:    narrativa detectivesca (lo que el jugador lee)
 *   formula:  representación formal en lógica proposicional
 *   evaluar:  función (solucion) => boolean — V si la pista es verdadera
 *   tipo:     'implicacion' | 'negacion' | 'disyuncion' | 'conjuncion'
 */
const PISTAS_POR_CUARTO = {
  cocina: [
    {
      texto: 'Las manchas en el fogón sugieren que el arma no fue usada aquí.',
      formula: 'lugar_crimen ≠ cocina  →  ¬(arma_usada_en_cocina)',
      evaluar: sol => sol.l !== 'cocina',
      tipo: 'implicacion',
    },
    {
      texto: 'El mayordomo juró haber visto al Coronel Mostaza salir de la cocina esa noche.',
      formula: 'testigo(mayordomo) → visto(coronel, cocina)',
      evaluar: sol => sol.s === 'coronel',
      tipo: 'implicacion',
    },
  ],
  ballroom: [
    {
      texto: 'El piano tiene polvo intacto: nadie tocó este cuarto durante el crimen.',
      formula: '¬presente(sospechoso, ballroom)',
      evaluar: sol => sol.l !== 'ballroom',
      tipo: 'negacion',
    },
    {
      texto: 'Se encontró una cuerda enredada en las cortinas del salón.',
      formula: 'encontrado(cuerda, ballroom) ∨ arma_olvidada(cuerda)',
      evaluar: sol => sol.a === 'cuerda',
      tipo: 'disyuncion',
    },
  ],
  conserv: [
    {
      texto: 'La ventana forzada indica que el culpable entró o salió por aquí.',
      formula: 'ruta_escape(culpable) → pasó_por(conservatorio)',
      evaluar: sol => sol.l === 'conserv',
      tipo: 'implicacion',
    },
    {
      texto: 'Las plantas pisoteadas señalan que alguien forcejó en el conservatorio.',
      formula: 'forcejeo(conservatorio) ↔ crimen_aquí(conservatorio)',
      evaluar: sol => sol.l === 'conserv',
      tipo: 'bicondicional',
    },
  ],
  billar: [
    {
      texto: 'El taco de billar tiene marcas de sangre: el arma estuvo aquí.',
      formula: 'rastro_sangre(billar) → arma_estuvo(billar)',
      evaluar: sol => sol.l === 'billar',
      tipo: 'implicacion',
    },
    {
      texto: 'La Srta. Escarlata fue vista discutiendo acaloradamente antes de la medianoche.',
      formula: 'discusión(señorita, billar) → sospechosa(señorita)',
      evaluar: sol => sol.s === 'señorita',
      tipo: 'implicacion',
    },
  ],
  biblioteca: [
    {
      texto: 'Un libro de venenos está abierto; alguien estudió cómo actuar sin dejar huellas.',
      formula: 'libro_abierto(venenos) → premeditación(culpable)',
      evaluar: sol => sol.l === 'biblioteca',
      tipo: 'implicacion',
    },
    {
      texto: 'El candelabro de la repisa ha sido movido recientemente.',
      formula: 'movido(candelabro) ∧ ¬en_sitio(candelabro)',
      evaluar: sol => sol.a === 'candelabro',
      tipo: 'conjuncion',
    },
  ],
  estudio: [
    {
      texto: 'El Prof. Ciruela tenía acceso exclusivo a este estudio y sus documentos están revueltos.',
      formula: 'acceso_exclusivo(profesor, estudio) → sospechoso(profesor)',
      evaluar: sol => sol.s === 'profesor',
      tipo: 'implicacion',
    },
    {
      texto: 'Se halló un revólver descargado detrás del escritorio.',
      formula: 'encontrado(revolver, estudio) → arma_descartada(revolver) ∨ arma_usada(revolver)',
      evaluar: sol => sol.a === 'revolver',
      tipo: 'disyuncion',
    },
  ],
  sala: [
    {
      texto: 'La llave inglesa de la caja de herramientas está ausente sin explicación.',
      formula: '¬en_caja(llave) → arma_posible(llave)',
      evaluar: sol => sol.a === 'llave',
      tipo: 'negacion',
    },
    {
      texto: 'La Sra. Pavorreal afirma haber pasado toda la noche en la sala principal.',
      formula: 'coartada(señora, sala) ↔ ¬culpable(señora)',
      evaluar: sol => sol.s !== 'señora',
      tipo: 'bicondicional',
    },
  ],
  comedor: [
    {
      texto: 'Una copa de vino envenenada fue hallada: el crimen pudo ser aquí.',
      formula: 'copa_envenenada(comedor) → crimen_posible(comedor)',
      evaluar: sol => sol.l === 'comedor',
      tipo: 'implicacion',
    },
    {
      texto: 'El Rev. Verde y la Srta. Blanca no pueden estar ambos en el mismo lugar del crimen.',
      formula: '¬(culpable(reverendo) ∧ culpable(blanca))',
      evaluar: sol => !(sol.s === 'reverendo' || sol.s === 'blanca'),
      tipo: 'negacion',
    },
  ],
};

/**
 * Aristas del grafo G = (CUARTOS_DEF, CONEXIONES).
 * Cada par [a, b] representa una arista no dirigida (pasillo bidireccional).
 * Complejidad del grafo resultante: |V|=8, |E|=12, grafo conexo.
 */
const CONEXIONES = [
  ['cocina',    'ballroom'],
  ['ballroom',  'conserv'],
  ['cocina',    'comedor'],
  ['comedor',   'sala'],
  ['comedor',   'ballroom'],
  ['ballroom',  'billar'],
  ['conserv',   'billar'],
  ['billar',    'biblioteca'],
  ['biblioteca','estudio'],
  ['estudio',   'sala'],
  ['sala',      'comedor'],
  ['estudio',   'ballroom'],
];
