const { useState, useRef, useEffect, useCallback } = React;

const GRID_SIZE = 101;
const CELL_SIZE = 6;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;

// Directions: 0=up, 1=right, 2=down, 3=left
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

function createInitialState() {
  return {
    grid: new Uint8Array(GRID_SIZE * GRID_SIZE),
    antX: Math.floor(GRID_SIZE / 2),
    antY: Math.floor(GRID_SIZE / 2),
    antDir: 0,
    steps: 0,
  };
}

function step(state) {
  const { grid, antX, antY, antDir } = state;
  const idx = antY * GRID_SIZE + antX;
  const isBlack = grid[idx];

  // Turn: white → right, black → left
  const newDir = isBlack ? (antDir + 3) % 4 : (antDir + 1) % 4;

  // Flip color
  grid[idx] = isBlack ? 0 : 1;

  // Move forward
  let newX = antX + DX[newDir];
  let newY = antY + DY[newDir];

  // Wrap around
  if (newX < 0) newX = GRID_SIZE - 1;
  if (newX >= GRID_SIZE) newX = 0;
  if (newY < 0) newY = GRID_SIZE - 1;
  if (newY >= GRID_SIZE) newY = 0;

  state.antX = newX;
  state.antY = newY;
  state.antDir = newDir;
  state.steps++;
}

function LangtonsAnt() {
  const canvasRef = useRef(null);
  const stateRef = useRef(createInitialState());
  const runningRef = useRef(false);
  const animFrameRef = useRef(null);
  const [steps, setSteps] = useState(0);
  const [running, setRunning] = useState(false);
  const [stepsPerFrame, setStepsPerFrame] = useState(10);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { grid, antX, antY } = stateRef.current;

    // Draw grid
    const imageData = ctx.createImageData(CANVAS_SIZE, CANVAS_SIZE);
    const data = imageData.data;

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const isBlack = grid[y * GRID_SIZE + x];
        // "Black" cells use the site's ink color (zinc-900).
        const r = isBlack ? 24 : 255, g = isBlack ? 24 : 255, b = isBlack ? 27 : 255;
        for (let dy = 0; dy < CELL_SIZE; dy++) {
          for (let dx = 0; dx < CELL_SIZE; dx++) {
            const px = x * CELL_SIZE + dx;
            const py = y * CELL_SIZE + dy;
            const i = (py * CANVAS_SIZE + px) * 4;
            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
            data[i + 3] = 255;
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Draw ant (the lab's emerald accent)
    ctx.fillStyle = '#10b981';
    ctx.fillRect(antX * CELL_SIZE, antY * CELL_SIZE, CELL_SIZE, CELL_SIZE);
  }, []);

  const tick = useCallback(() => {
    for (let i = 0; i < stepsPerFrame; i++) {
      step(stateRef.current);
    }
    setSteps(stateRef.current.steps);
    draw();
    if (runningRef.current) {
      animFrameRef.current = requestAnimationFrame(tick);
    }
  }, [draw, stepsPerFrame]);

  const handleStart = useCallback(() => {
    runningRef.current = true;
    setRunning(true);
    animFrameRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const handleStop = useCallback(() => {
    runningRef.current = false;
    setRunning(false);
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
  }, []);

  const handleReset = useCallback(() => {
    handleStop();
    stateRef.current = createInitialState();
    setSteps(0);
    draw();
  }, [handleStop, draw]);

  useEffect(() => {
    draw();
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [draw]);

  // Title and description live in the page header (langtons-ant/index.html).
  return (
    <div className={LAB_UI.stage}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            className="block h-auto w-full max-w-[606px] rounded-lg ring-1 ring-zinc-900/10"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        <aside className="flex flex-col gap-6">
          <div className="flex gap-2">
            <button onClick={running ? handleStop : handleStart} className={LAB_UI.btn + ' flex-1'}>
              {running ? 'Pause' : 'Start'}
            </button>
            <button onClick={handleReset} className={LAB_UI.btnSecondary}>Reset</button>
          </div>

          <label className={LAB_UI.field}>
            <span className={LAB_UI.fieldLabel}>
              Speed <span className={LAB_UI.value}>{stepsPerFrame} steps / frame</span>
            </span>
            <input
              type="range"
              min="1"
              max="100"
              value={stepsPerFrame}
              onChange={(e) => setStepsPerFrame(parseInt(e.target.value))}
              className={LAB_UI.range}
            />
          </label>

          <div className={LAB_UI.stat}>
            <p className={LAB_UI.statLabel}>Steps</p>
            <p className="mt-1 font-mono text-lg text-zinc-900">{steps.toLocaleString()}</p>
          </div>

          <div>
            <p className={LAB_UI.label}>Rules</p>
            <ol className="mt-3 space-y-2 text-sm leading-relaxed text-zinc-600">
              {['On a white cell, turn right.', 'On a black cell, turn left.', 'Flip the color of the cell.', 'Move forward one cell.'].map((rule, i) => (
                <li key={rule} className="flex gap-3">
                  <span className="font-mono text-xs leading-6 text-zinc-400">{i + 1}</span>
                  {rule}
                </li>
              ))}
            </ol>
          </div>

          <p className={LAB_UI.caption}>
            After roughly 10,000 steps the chaos settles into a repeating diagonal “highway”. This grid wraps
            around at the edges, so the highway eventually runs back into its own trail.
          </p>
        </aside>
      </div>
    </div>
  );
}
