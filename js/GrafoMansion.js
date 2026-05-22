/**
 * GrafoMansion.js — Módulo de Teoría de Grafos
 * Misterio en Villa Oscura — Demo Académico
 *
 * Implementa un grafo no dirigido G = (V, E) con lista de adyacencia.
 * Expone los algoritmos BFS y Dijkstra usados por el motor del juego.
 *
 * Complejidades:
 *   bfs      → O(V + E)
 *   dijkstra → O((V + E) log V)  [simulado con Set, no heap]
 */

class GrafoMansion {
  constructor() {
    /** @type {Map<string, {name:string, x:number, y:number, color:string}>} */
    this.vertices = new Map();

    /** @type {Map<string, Set<string>>} Lista de adyacencia */
    this.aristas  = new Map();
  }

  /**
   * Agrega un vértice (cuarto) al grafo.
   * @param {string} id     - Identificador único
   * @param {string} name   - Nombre para mostrar
   * @param {number} x      - Posición X relativa [0,1]
   * @param {number} y      - Posición Y relativa [0,1]
   * @param {string} color  - Color hex base
   */
  agregar(id, name, x, y, color) {
    this.vertices.set(id, { name, x, y, color });
    this.aristas.set(id, new Set());
  }

  /**
   * Agrega una arista no dirigida entre dos vértices.
   * @param {string} a
   * @param {string} b
   */
  conectar(a, b) {
    this.aristas.get(a).add(b);
    this.aristas.get(b).add(a);
  }

  /**
   * BFS desde un origen con profundidad máxima.
   * Usado para calcular cuartos alcanzables en N movimientos.
   *
   * @param {string} origen
   * @param {number} pasos  - Máximo de pasos (profundidad BFS)
   * @returns {{ reachable: Set<string>, distances: Map<string,number> }}
   */
  bfs(origen, pasos) {
    const visited = new Map([[origen, 0]]);
    const queue = [origen];

    while (queue.length) {
      const curr = queue.shift();
      const dist = visited.get(curr);
      if (dist >= pasos) continue;

      for (const nb of this.aristas.get(curr)) {
        if (!visited.has(nb)) {
          visited.set(nb, dist + 1);
          queue.push(nb);
        }
      }
    }

    const reachable = new Set(visited.keys());
    reachable.delete(origen);
    return { reachable, distances: visited };
  }

  /**
   * Dijkstra para ruta mínima entre dos vértices.
   * Con pesos uniformes equivale a BFS, pero se expone
   * como algoritmo formal en el panel de debug académico.
   *
   * @param {string} origen
   * @param {string} destino
   * @returns {{ dist: number, path: string[] }}
   */
  dijkstra(origen, destino) {
    const dist     = new Map();
    const prev     = new Map();
    const unvisited = new Set(this.vertices.keys());

    for (const id of this.vertices.keys()) dist.set(id, Infinity);
    dist.set(origen, 0);

    while (unvisited.size) {
      // Nodo no visitado con menor distancia
      let u = null;
      for (const id of unvisited) {
        if (u === null || dist.get(id) < dist.get(u)) u = id;
      }

      if (dist.get(u) === Infinity || u === destino) break;
      unvisited.delete(u);

      for (const nb of this.aristas.get(u)) {
        const alt = dist.get(u) + 1; // peso uniforme = 1
        if (alt < dist.get(nb)) {
          dist.set(nb, alt);
          prev.set(nb, u);
        }
      }
    }

    // Reconstruir camino hacia atrás
    const path = [];
    let curr = destino;
    while (prev.has(curr)) { path.unshift(curr); curr = prev.get(curr); }
    if (path.length) path.unshift(origen);

    return { dist: dist.get(destino), path };
  }

  /**
   * Grado de un vértice (número de aristas incidentes).
   * @param {string} id
   * @returns {number}
   */
  gradoNodo(id) {
    return this.aristas.get(id).size;
  }

  /**
   * Verifica si el grafo es conexo usando BFS desde el primer vértice.
   * Un grafo es conexo si todos los vértices son alcanzables desde cualquier origen.
   * @returns {boolean}
   */
  esConexo() {
    const primerVertice = [...this.vertices.keys()][0];
    const { reachable } = this.bfs(primerVertice, 999);
    return reachable.size === this.vertices.size - 1;
  }

  /**
   * Número total de aristas del grafo.
   * Divide entre 2 porque cada arista está representada dos veces (no dirigido).
   * @returns {number}
   */
  get totalAristas() {
    let sum = 0;
    for (const s of this.aristas.values()) sum += s.size;
    return sum / 2;
  }
}
