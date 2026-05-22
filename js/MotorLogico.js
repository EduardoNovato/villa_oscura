/**
 * MotorLogico.js — Módulo de Lógica Proposicional
 * Misterio en Villa Oscura — Demo Académico
 *
 * Mantiene una Base de Conocimiento BC = { φ₁, φ₂, ..., φₙ }
 * donde cada fórmula φᵢ es una restricción sobre las variables del juego.
 *
 * Operaciones principales:
 *   - agregarFormula(φ): BC ← BC ∪ { φ }
 *   - esConsistente(h):  verifica que BC ∪ { h } no sea insatisfacible
 *   - generarTablaVerdad(i): genera la tabla de verdad de φᵢ
 */

class MotorLogico {
  constructor() {
    /**
     * Base de conocimiento.
     * Cada entrada: { texto: string, eval: (asig) => boolean, vars: string[] }
     * @type {Array<{texto:string, eval:Function, vars:string[]}>}
     */
    this.bc = [];
  }

  /**
   * Agrega una fórmula a la base de conocimiento.
   *
   * @param {string}   texto  - Representación legible (p.ej. "¬coronel_culpable")
   * @param {function} evalFn - Función (asignacion: Object) => boolean
   *   donde asignacion es un mapa { variable: boolean }
   * @param {string[]} vars   - Variables proposicionales que aparecen en la fórmula
   */
  agregarFormula(texto, evalFn, vars) {
    this.bc.push({ texto, eval: evalFn, vars });
  }

  /**
   * Verifica si una hipótesis (s, a, l) es consistente con la BC.
   * Una hipótesis es inconsistente si existe φᵢ ∈ BC tal que
   * φᵢ evalúa a FALSE bajo la asignación que corresponde a (s, a, l).
   *
   * @param {[string, string, string]} h - Hipótesis [sospechoso, arma, lugar]
   * @returns {{ ok: boolean, conflicto?: string }}
   */
  esConsistente(h) {
    for (const f of this.bc) {
      const asig = this._hipToAsig(h, f.vars);
      if (!f.eval(asig)) {
        return { ok: false, conflicto: f.texto };
      }
    }
    return { ok: true };
  }

  /**
   * Convierte una hipótesis en una asignación de variables booleanas.
   * Las variables que correspondan a los elementos de h son TRUE;
   * el resto son FALSE.
   *
   * @param {[string, string, string]} h
   * @param {string[]} vars
   * @returns {Object} mapa variable → boolean
   */
  _hipToAsig(h, vars) {
    const asig = {};
    for (const v of vars) {
      // Una variable es verdadera si su nombre contiene algún id de la hipótesis
      asig[v] = h.some(id => v.includes(id));
    }
    return asig;
  }

  /**
   * Genera la tabla de verdad para la fórmula en índice formulaIdx.
   * Enumera todas las 2^n combinaciones de valores para las variables.
   * Limitado a las primeras 3 variables para mantener la tabla legible en UI.
   *
   * @param {number} formulaIdx - Índice de la fórmula en BC
   * @returns {{ vars: string[], rows: Array<{asig:Object, resultado:boolean}> }|null}
   */
  generarTablaVerdad(formulaIdx) {
    const f = this.bc[formulaIdx];
    if (!f) return null;

    const vars = f.vars.slice(0, 3); // máximo 3 vars para tabla manejable
    const rows = [];
    const n = Math.pow(2, vars.length);

    for (let i = 0; i < n; i++) {
      const asig = {};
      vars.forEach((v, j) => {
        // Bit j-ésimo de i determina el valor de la variable j
        asig[v] = !!((i >> (vars.length - 1 - j)) & 1);
      });
      rows.push({ asig, resultado: f.eval(asig) });
    }

    return { vars, rows };
  }

  /**
   * Cantidad de fórmulas en la base de conocimiento.
   * @returns {number}
   */
  get tamañoBC() { return this.bc.length; }

  /**
   * Retorna las últimas N fórmulas de BC (para mostrar en debug).
   * @param {number} n
   * @returns {Array}
   */
  ultimasFormulas(n = 6) {
    return this.bc.slice(-n);
  }

  /**
   * Forward Chaining básico sobre probabilidades.
   * Recibe el resultado de MC.calcularProbabilidades() y deriva
   * nuevas fórmulas deterministas: si P(X)=0 → ¬X es demostrable.
   *
   * @param {{ sospechosos: Map, armas: Map, lugares: Map }} probs
   * @returns {string[]} Conclusiones nuevas derivadas
   */
  forwardChain(probs) {
    const nuevas = [];

    // Helper: convierte un id en nombre legible si está disponible globalmente
    const nombre = (id) => {
      if (typeof SOSPECHOSOS !== 'undefined') {
        const s = SOSPECHOSOS.find(x => x.id === id);
        if (s) return s.name;
        const a = ARMAS.find(x => x.id === id);
        if (a) return a.name;
        const l = CUARTOS_DEF.find(x => x.id === id);
        if (l) return l.name;
      }
      return id;
    };

    const check = (map, prefijo, etiqueta) => {
      for (const [id, p] of map) {
        const key  = prefijo + id;
        const nom  = nombre(id);

        if (p === 0 && !this.bc.some(f => f.texto.includes(key + '_elim'))) {
          this.agregarFormula(
            `¬(${etiqueta} "${nom}")  [deducción: P=0]  ${key}_elim`,
            asig => !asig[key],
            [key]
          );
          nuevas.push(`¬(${etiqueta} "${nom}") — probabilidad 0%, descartado`);
        }

        if (p === 1 && !this.bc.some(f => f.texto.includes(key + '_cert'))) {
          this.agregarFormula(
            `${etiqueta} es "${nom}"  [deducción: P=100%]  ${key}_cert`,
            () => true,
            [key]
          );
          nuevas.push(`${etiqueta} es definitivamente "${nom}" — probabilidad 100%`);
        }
      }
    };

    check(probs.sospechosos, 'sosp_',  'El culpable');
    check(probs.armas,       'arma_',  'El arma');
    check(probs.lugares,     'lugar_', 'El lugar del crimen');
    return nuevas;
  }

  /**
   * Genera una pista de implicación al inicio de la partida.
   * Forma: "Si el culpable es X → ¬(el arma es Y)"
   */
  generarPistasImplicacion(cartasIds, todosS, todasA) {
    const pistas = [];
    const sospDesconocidos  = todosS.filter(s => !cartasIds.includes(s));
    const armasDesconocidas = todasA.filter(a => !cartasIds.includes(a));

    if (sospDesconocidos.length >= 2 && armasDesconocidas.length >= 2) {
      const s1Id = sospDesconocidos[0];
      const a1Id = armasDesconocidas[0];

      // Obtener nombres legibles
      const s1Nom = (typeof SOSPECHOSOS !== 'undefined'
        ? SOSPECHOSOS.find(x => x.id === s1Id)?.name : null) || s1Id;
      const a1Nom = (typeof ARMAS !== 'undefined'
        ? ARMAS.find(x => x.id === a1Id)?.name : null) || a1Id;

      const texto  = `Si el culpable es ${s1Nom}  →  ¬(el arma es ${a1Nom})`;
      const evalFn = (asig) => !(asig['sosp_' + s1Id] && asig['arma_' + a1Id]);
      pistas.push({ texto, evalFn, vars: ['sosp_' + s1Id, 'arma_' + a1Id] });
      this.agregarFormula(texto, evalFn, ['sosp_' + s1Id, 'arma_' + a1Id]);
    }
    return pistas;
  }
}
