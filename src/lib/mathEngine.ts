export type Matrix = number[][];
export type Vector = number[];

export interface RowOperation {
  step: number;
  description: string;
  matrix: Matrix;
}

export interface TransformationTerm {
  colIndex: number;
  label: string;
  matrixValue: number;
  inputValue: number;
  product: number;
}

export interface TransformationRowStep {
  rowIndex: number;
  outputLabel: string;
  unit: string;
  terms: TransformationTerm[];
  sum: number;
  formulaString: string;
}

export interface LinearTransformationResult {
  matrix: Matrix;
  inputVector: Vector;
  inputLabels: string[];
  outputVector: Vector;
  outputLabels: string[];
  outputUnits: string[];
  steps: TransformationRowStep[];
  inputNorm: number;
  outputNorm: number;
  scalingFactor: number;
  dimensions: { rows: number; cols: number };
}

export interface RankNullityResult {
  originalMatrix: Matrix;
  rref: Matrix;
  rows: number;
  cols: number;
  rank: number;
  nullity: number;
  rankNullityHolds: boolean;
  equation: string;
  pivotColumns: number[]; // 0-indexed
  freeColumns: number[];  // 0-indexed
  pivotPositions: Array<{ row: number; col: number }>;
  nullSpaceBasis: Vector[];
  columnSpaceBasis: Vector[];
  rowOperations: RowOperation[];
  determinant: number | null;
  interpretation: string;
  isFullColumnRank: boolean;
  isFullRowRank: boolean;
}

const EPSILON = 1e-9;

export function roundNum(value: number, decimals = 4): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Math.abs(rounded) < EPSILON ? 0 : rounded;
}

export function cloneMatrix(matrix: Matrix): Matrix {
  return matrix.map((row) => row.map((v) => (Number.isFinite(v) ? v : 0)));
}

export function validateMatrix(matrix: Matrix): { valid: boolean; error?: string } {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { valid: false, error: 'Matrix must contain at least one row.' };
  }
  const cols = matrix[0]?.length ?? 0;
  if (cols === 0) {
    return { valid: false, error: 'Matrix must contain at least one column.' };
  }
  if (matrix.length > 6 || cols > 6) {
    return { valid: false, error: 'Matrix dimensions are limited to 6×6 for readable step-by-step display.' };
  }
  for (let i = 0; i < matrix.length; i++) {
    if (!Array.isArray(matrix[i]) || matrix[i].length !== cols) {
      return { valid: false, error: `Row ${i + 1} must have exactly ${cols} columns.` };
    }
    for (let j = 0; j < cols; j++) {
      if (typeof matrix[i][j] !== 'number' || !Number.isFinite(matrix[i][j])) {
        return { valid: false, error: `Entry at row ${i + 1}, column ${j + 1} must be a finite number.` };
      }
    }
  }
  return { valid: true };
}

export function computeVectorNorm(v: Vector): number {
  return Math.sqrt(v.reduce((acc, x) => acc + x * x, 0));
}

export function computeMatrixVectorTransformation(
  matrix: Matrix,
  inputVector: Vector,
  inputLabels?: string[],
  outputLabels?: string[],
  outputUnits?: string[]
): LinearTransformationResult {
  const m = matrix.length;
  const n = matrix[0]?.length ?? 0;
  if (n === 0 || inputVector.length !== n) {
    throw new Error(`Dimension mismatch: matrix has ${n} columns but input vector has ${inputVector.length} entries.`);
  }

  const resolvedInputLabels = inputLabels && inputLabels.length === n
    ? inputLabels
    : Array.from({ length: n }, (_, i) => `x${i + 1}`);
  const resolvedOutputLabels = outputLabels && outputLabels.length === m
    ? outputLabels
    : Array.from({ length: m }, (_, i) => `y${i + 1}`);
  const resolvedOutputUnits = outputUnits && outputUnits.length === m
    ? outputUnits
    : Array.from({ length: m }, () => '');

  const steps: TransformationRowStep[] = [];
  const outputVector: Vector = [];

  for (let i = 0; i < m; i++) {
    const terms: TransformationTerm[] = [];
    let sum = 0;
    for (let j = 0; j < n; j++) {
      const a = matrix[i][j];
      const x = inputVector[j];
      const prod = a * x;
      sum += prod;
      terms.push({
        colIndex: j,
        label: resolvedInputLabels[j],
        matrixValue: roundNum(a, 4),
        inputValue: roundNum(x, 4),
        product: roundNum(prod, 4),
      });
    }
    const formulaString = terms
      .map((t) => `(${roundNum(t.matrixValue, 3)} × ${roundNum(t.inputValue, 3)})`)
      .join(' + ');
    const roundedSum = roundNum(sum, 4);
    outputVector.push(roundedSum);
    steps.push({
      rowIndex: i,
      outputLabel: resolvedOutputLabels[i],
      unit: resolvedOutputUnits[i],
      terms,
      sum: roundedSum,
      formulaString: `${formulaString} = ${roundedSum}`,
    });
  }

  const inputNorm = roundNum(computeVectorNorm(inputVector), 4);
  const outputNorm = roundNum(computeVectorNorm(outputVector), 4);
  const scalingFactor = inputNorm > EPSILON ? roundNum(outputNorm / inputNorm, 4) : 0;

  return {
    matrix: cloneMatrix(matrix),
    inputVector: inputVector.map((x) => roundNum(x, 4)),
    inputLabels: resolvedInputLabels,
    outputVector,
    outputLabels: resolvedOutputLabels,
    outputUnits: resolvedOutputUnits,
    steps,
    inputNorm,
    outputNorm,
    scalingFactor,
    dimensions: { rows: m, cols: n },
  };
}

export function computeDeterminant(matrix: Matrix): number | null {
  const m = matrix.length;
  const n = matrix[0]?.length ?? 0;
  if (m !== n || m === 0) return null;

  const A = cloneMatrix(matrix);
  let det = 1;

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(A[col][col]);
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(A[r][col]) > maxVal) {
        maxVal = Math.abs(A[r][col]);
        pivotRow = r;
      }
    }
    if (maxVal < EPSILON) return 0;

    if (pivotRow !== col) {
      const temp = A[col];
      A[col] = A[pivotRow];
      A[pivotRow] = temp;
      det *= -1;
    }

    const pivot = A[col][col];
    det *= pivot;

    for (let r = col + 1; r < n; r++) {
      const factor = A[r][col] / pivot;
      for (let c = col; c < n; c++) {
        A[r][c] -= factor * A[col][c];
      }
    }
  }

  return roundNum(det, 4);
}

export function analyzeRankNullity(rawMatrix: Matrix): RankNullityResult {
  const check = validateMatrix(rawMatrix);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid matrix.');
  }

  const m = rawMatrix.length;
  const n = rawMatrix[0].length;
  const A = cloneMatrix(rawMatrix);
  const originalMatrix = cloneMatrix(rawMatrix);
  const rowOperations: RowOperation[] = [];
  const pivotPositions: Array<{ row: number; col: number }> = [];

  let stepCount = 0;
  let pivotRow = 0;

  for (let col = 0; col < n && pivotRow < m; col++) {
    // Partial pivoting for numerical stability
    let maxRow = pivotRow;
    let maxAbs = Math.abs(A[pivotRow][col]);
    for (let r = pivotRow + 1; r < m; r++) {
      if (Math.abs(A[r][col]) > maxAbs) {
        maxAbs = Math.abs(A[r][col]);
        maxRow = r;
      }
    }

    if (maxAbs < EPSILON) {
      continue;
    }

    if (maxRow !== pivotRow) {
      const tmp = A[pivotRow];
      A[pivotRow] = A[maxRow];
      A[maxRow] = tmp;
      stepCount += 1;
      rowOperations.push({
        step: stepCount,
        description: `Swap R${pivotRow + 1} ↔ R${maxRow + 1}`,
        matrix: A.map((row) => row.map((v) => roundNum(v, 3))),
      });
    }

    const pivotVal = A[pivotRow][col];
    if (Math.abs(pivotVal - 1) > EPSILON) {
      for (let c = col; c < n; c++) {
        A[pivotRow][c] /= pivotVal;
      }
      stepCount += 1;
      rowOperations.push({
        step: stepCount,
        description: `R${pivotRow + 1} ← R${pivotRow + 1} / (${roundNum(pivotVal, 3)})`,
        matrix: A.map((row) => row.map((v) => roundNum(v, 3))),
      });
    }

    // Eliminate column entries above and below pivot (Gauss-Jordan -> RREF)
    let eliminatedAny = false;
    const opsSummary: string[] = [];
    for (let r = 0; r < m; r++) {
      if (r === pivotRow) continue;
      const factor = A[r][col];
      if (Math.abs(factor) > EPSILON) {
        for (let c = col; c < n; c++) {
          A[r][c] -= factor * A[pivotRow][c];
        }
        A[r][col] = 0;
        eliminatedAny = true;
        const sign = factor > 0 ? '-' : '+';
        opsSummary.push(`R${r + 1} ${sign} ${roundNum(Math.abs(factor), 3)}·R${pivotRow + 1}`);
      }
    }

    if (eliminatedAny) {
      stepCount += 1;
      rowOperations.push({
        step: stepCount,
        description: opsSummary.join('; '),
        matrix: A.map((row) => row.map((v) => roundNum(v, 3))),
      });
    }

    pivotPositions.push({ row: pivotRow, col });
    pivotRow += 1;
  }

  const rref = A.map((row) => row.map((v) => roundNum(v, 4)));
  const pivotColumns = pivotPositions.map((p) => p.col);
  const pivotColSet = new Set(pivotColumns);
  const freeColumns: number[] = [];
  for (let c = 0; c < n; c++) {
    if (!pivotColSet.has(c)) {
      freeColumns.push(c);
    }
  }

  const rank = pivotColumns.length;
  const nullity = n - rank;

  // Null space (kernel) basis: for each free variable x_f = 1, others = 0
  const nullSpaceBasis: Vector[] = freeColumns.map((freeCol) => {
    const basisVec = new Array(n).fill(0);
    basisVec[freeCol] = 1;
    for (const pos of pivotPositions) {
      basisVec[pos.col] = roundNum(-rref[pos.row][freeCol], 4);
    }
    return basisVec;
  });

  // Column space (range) basis: original columns at pivot indices
  const columnSpaceBasis: Vector[] = pivotColumns.map((colIdx) =>
    originalMatrix.map((row) => roundNum(row[colIdx], 4))
  );

  const isFullColumnRank = rank === n;
  const isFullRowRank = rank === m;
  const determinant = m === n ? computeDeterminant(originalMatrix) : null;

  let interpretation = '';
  if (nullity === 0) {
    interpretation = `All ${n} input columns are linearly independent (Rank = ${rank}, Nullity = 0). No non-zero input vector maps to the zero output vector, meaning every input feature carries unique directional information under this transformation. Note: Rank describes algebraic independence of features, not flood severity itself.`;
  } else {
    const freeList = freeColumns.map((c) => `x${c + 1}`).join(', ');
    interpretation = `${rank} of ${n} columns are linearly independent while ${nullity} column${nullity > 1 ? 's' : ''} (${freeList}) are linearly dependent combinations of pivot columns. A ${nullity}-dimensional family of input variations maps to zero output (the Null Space/Kernel), indicating redundant feature directions in this matrix model. Note: Rank measures feature independence, not flood severity.`;
  }

  return {
    originalMatrix,
    rref,
    rows: m,
    cols: n,
    rank,
    nullity,
    rankNullityHolds: rank + nullity === n,
    equation: `Rank(A) + Nullity(A) = ${rank} + ${nullity} = ${n}`,
    pivotColumns,
    freeColumns,
    pivotPositions,
    nullSpaceBasis,
    columnSpaceBasis,
    rowOperations,
    determinant,
    interpretation,
    isFullColumnRank,
    isFullRowRank,
  };
}

export function formatMatrixNumber(v: number): string {
  const cleaned = Math.abs(v) < 1e-6 ? 0 : v;
  return Number.isInteger(cleaned) ? cleaned.toString() : cleaned.toFixed(2).replace(/\.?0+$/, '');
}
