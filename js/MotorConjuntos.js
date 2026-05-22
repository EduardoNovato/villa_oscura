/**
 * MotorConjuntos.js — Módulo de Teoría de Conjuntos
 * Misterio en Villa Oscura — Demo Académico
 *
 * Modela el espacio de hipótesis como el producto cartesiano
 * U = S × A × L, y reduce el conjunto de candidatos K ⊆ U
 * mediante operaciones de diferencia e intersección.
 *
 * Estado inicial:  K = U, |K| = |S| × |A| × |L|
 * Tras cada pista: K ← K − { (s,a,l) ∈ K | predicado descarta (s,a,l) }
 * Solución:        |K| = 1
 */

class MotorConjuntos {
  /**
   * @param {string[]} sospechosos - IDs del conjunto S
   * @param {string[]} armas       - IDs del conjunto A
   * @param {string[]} lugares     - IDs del conjunto L
   */
  constructor(sospechosos, armas, lugares) {
    this.S = sospechosos;
    this.A = armas;
    this.L = lugares;

    /**
     * Universo U = S × A × L como array de tripletas.
     * Cada índice i representa la tripleta universo[i] = [s, a, l].
     * @type {Array<[string, string, string]>}
     */
    this.universo = [];
    for (const s of sospechosos)
      for (const a of armas)
        for (const l of lugares)
          this.universo.push([s, a, l]);

    /**
     * Conjunto de índices candidatos K ⊆ {0, ..., |U|-1}.
     * Usar índices en lugar de objetos evita comparaciones por referencia.
     * @type {Set<number>}
     */
    this.candidatos = new Set(this.universo.map((_, i) => i));

    /**
     * Historial de operaciones aplicadas sobre K.
     * Expuesto en el panel de debug académico.
     * @type {Array<{descripcion:string, eliminados:number, restantes:number}>}
     */
    this.ops = [];
  }

  /** Cardinalidad actual de K. */
  get cardinalidad() { return this.candidatos.size; }

  /** Cardinalidad del universo U = |S| × |A| × |L|. */
  get total() { return this.universo.length; }

  /**
   * Aplica una pista al conjunto de candidatos.
   * Operación: K ← K ∩ { (s,a,l) | predicado(s,a,l) = true }
   * Equivale a: K ← K − { (s,a,l) | predicado(s,a,l) = false }
   *
   * @param {function(string, string, string): boolean} predicado
   *   Retorna TRUE si la tripleta PERMANECE como candidata.
   * @param {string} descripcion - Texto para el historial de operaciones
   * @returns {number} Cantidad de elementos eliminados
   */
  aplicarPista(predicado, descripcion) {
    const antes = this.cardinalidad;

    for (const i of [...this.candidatos]) {
      const [s, a, l] = this.universo[i];
      if (!predicado(s, a, l)) this.candidatos.delete(i);
    }

    const despues = this.cardinalidad;
    const eliminados = antes - despues;
    this.ops.push({ descripcion, eliminados, restantes: despues });
    return eliminados;
  }

  /**
   * Descarta todas las tripletas que contengan un valor específico.
   * Operación: K ← K − { (s,a,l) ∈ K | tipo(s,a,l) = valor }
   *
   * @param {'sospechoso'|'arma'|'lugar'} tipo
   * @param {string} valor - ID del elemento a descartar
   * @returns {number} Cantidad de elementos eliminados
   */
  descartarElemento(tipo, valor) {
    const selector = (s, a, l) => {
      if (tipo === 'sospechoso') return s !== valor;
      if (tipo === 'arma')       return a !== valor;
      if (tipo === 'lugar')      return l !== valor;
    };
    return this.aplicarPista(selector, `Descartar ${tipo}: ${valor}`);
  }

  /**
   * Retorna las tripletas actualmente en K.
   * @returns {Array<[string, string, string]>}
   */
  getCandidatos() {
    return [...this.candidatos].map(i => this.universo[i]);
  }

  /** @returns {boolean} */
  esSolucionUnica() { return this.candidatos.size === 1; }

  /**
   * Retorna la solución única si |K| = 1, null en caso contrario.
   * @returns {[string, string, string]|null}
   */
  getSolucionUnica() {
    if (!this.esSolucionUnica()) return null;
    return [...this.candidatos].map(i => this.universo[i])[0];
  }

  /**
   * Última operación registrada en el historial.
   * @returns {{descripcion:string, eliminados:number, restantes:number}|null}
   */
  get ultimaOp() {
    return this.ops.length > 0 ? this.ops[this.ops.length - 1] : null;
  }

  /**
   * Motor de Probabilidades Bayesiano.
   * P(X culpable) = |{ (s,a,l) ∈ K | X ∈ {s,a,l} }| / |K|
   *
   * Retorna un mapa con la probabilidad de cada elemento
   * de ser parte de la solución, dado el conjunto K actual.
   *
   * @returns {{
   *   sospechosos: Map<string,number>,
   *   armas: Map<string,number>,
   *   lugares: Map<string,number>
   * }}
   */
  calcularProbabilidades() {
    const cands = this.getCandidatos();
    const total = cands.length;
    if (total === 0) return { sospechosos: new Map(), armas: new Map(), lugares: new Map() };

    const cntS = new Map(), cntA = new Map(), cntL = new Map();
    for (const id of this.S) cntS.set(id, 0);
    for (const id of this.A) cntA.set(id, 0);
    for (const id of this.L) cntL.set(id, 0);

    for (const [s, a, l] of cands) {
      cntS.set(s, (cntS.get(s) || 0) + 1);
      cntA.set(a, (cntA.get(a) || 0) + 1);
      cntL.set(l, (cntL.get(l) || 0) + 1);
    }

    const toProb = (map) => {
      const out = new Map();
      for (const [k, v] of map) out.set(k, v / total);
      return out;
    };
    return { sospechosos: toProb(cntS), armas: toProb(cntA), lugares: toProb(cntL) };
  }

  /**
   * Retorna los elementos con probabilidad máxima en cada categoría.
   * Cuando P(X) = 1.0, X es definitivamente parte de la solución.
   * @returns {{ s: string|null, a: string|null, l: string|null }}
   */
  mejoresHipotesis() {
    const probs = this.calcularProbabilidades();
    const maxEntry = (map) => {
      let best = null, bestP = -1;
      for (const [k, p] of map) if (p > bestP) { bestP = p; best = k; }
      return { id: best, prob: bestP };
    };
    return {
      s: maxEntry(probs.sospechosos),
      a: maxEntry(probs.armas),
      l: maxEntry(probs.lugares),
    };
  }
}
